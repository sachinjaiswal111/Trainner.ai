import { generateNumericCode } from "@trainerr/crypto";
import { authOtpsRepository, withTransaction } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { AppError, ServiceUnavailableError } from "@trainerr/http";
import {
  API_ERROR_CODE,
  TRAINER_OTP_LENGTH,
  type RequestTrainerOtpDto,
  type TrainerOtpCooldownDetail,
  type TrainerOtpRequested,
} from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { whatsapp } from "../../../utils/whatsapp";
import { hashOtp } from "../../auth/services/auth.request-otp.service";

// Trainer onboarding step 1. Never looks up users/trainers, so the response
// cannot reveal whether a number belongs to an account. Only the newest code
// is ever valid; a failed WhatsApp send voids the code and is reported.
export async function requestTrainerOtp({ whatsappNumber }: RequestTrainerOtpDto): Promise<TrainerOtpRequested> {
  const purpose = OTP_PURPOSE.TRAINER_AUTH;
  logger.info("requestTrainerOtp: start");

  const latest = await authOtpsRepository.findLatestUnconsumedOtp(whatsappNumber, purpose);
  if (latest) {
    const waitMs = latest.createdAt.getTime() + env.OTP_RESEND_COOLDOWN_SECONDS * 1000 - Date.now();
    if (waitMs > 0) {
      const detail: TrainerOtpCooldownDetail = { retryAfterSeconds: Math.ceil(waitMs / 1000) };
      logger.info("requestTrainerOtp: within resend cooldown", { ...detail });
      throw new AppError("Please wait before requesting a new code", 429, [detail], API_ERROR_CODE.OTP_RESEND_COOLDOWN);
    }
  }

  const code = generateNumericCode(TRAINER_OTP_LENGTH);
  const otp = await withTransaction(async (tx) => {
    await authOtpsRepository.consumeAllOtps(whatsappNumber, purpose, tx);
    return authOtpsRepository.insertOtp(
      { phone: whatsappNumber, purpose, codeHash: hashOtp(code), expiresAt: new Date(Date.now() + env.OTP_TTL_SECONDS * 1000) },
      tx,
    );
  });

  try {
    await whatsapp.sendOtp(whatsappNumber, code, purpose);
  } catch (err) {
    // Void the undelivered code: it can't be guessed and the cooldown doesn't block a retry.
    await authOtpsRepository.consumeOtp(otp.id);
    logger.error("requestTrainerOtp: WhatsApp delivery failed", { otpId: otp.id, reason: err instanceof Error ? err.message : String(err) });
    throw new ServiceUnavailableError("We could not send the code on WhatsApp. Please try again.", API_ERROR_CODE.WHATSAPP_DELIVERY_FAILED);
  }

  logger.info("requestTrainerOtp: sent", { otpId: otp.id });
  return { expiresInSeconds: env.OTP_TTL_SECONDS, resendAvailableInSeconds: env.OTP_RESEND_COOLDOWN_SECONDS };
}
