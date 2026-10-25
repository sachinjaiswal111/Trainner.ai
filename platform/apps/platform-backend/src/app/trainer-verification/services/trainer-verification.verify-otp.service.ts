import { safeEqual } from "@trainerr/crypto";
import { authOtpsRepository, usersRepository } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { BadRequestError, TooManyRequestsError } from "@trainerr/http";
import { API_ERROR_CODE, isOnboardingCompleted, type TrainerWhatsAppVerified, type VerifyTrainerOtpDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { issueTrainerVerificationToken } from "./trainer-verification.token.service";

const invalid = () => new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
const tooMany = () => new TooManyRequestsError("Too many attempts - request a new code", API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);

// Every step is a single atomic statement, so concurrent requests can neither
// exceed the attempt limit (reserveOtpAttempt) nor consume a code twice (consumeOtp).
export async function verifyTrainerOtp({ whatsappNumber, otp }: VerifyTrainerOtpDto): Promise<TrainerWhatsAppVerified> {
  logger.info("verifyTrainerOtp: start");

  const record = await authOtpsRepository.findLatestUnconsumedOtp(whatsappNumber, OTP_PURPOSE.TRAINER_AUTH);
  if (!record) throw invalid();
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestError("This code has expired - request a new one", API_ERROR_CODE.OTP_EXPIRED);
  }

  // Count the attempt BEFORE comparing.
  const attempts = await authOtpsRepository.reserveOtpAttempt(record.id, env.OTP_MAX_ATTEMPTS);
  if (attempts === undefined) throw tooMany();

  // Plaintext codes (V1); the comparison is still constant-time.
  if (!safeEqual(otp, record.code)) {
    logger.warn("verifyTrainerOtp: wrong code", { otpId: record.id, attempts });
    throw attempts >= env.OTP_MAX_ATTEMPTS ? tooMany() : invalid();
  }

  // A concurrent request with the same code loses the race here (replay).
  if (!(await authOtpsRepository.consumeOtp(record.id))) throw invalid();

  // Only AFTER the number is proven: attach the existing trainer user (if any).
  // Nothing is created here - no trainer user with this number means user: null.
  const found = await usersRepository.findUserOnboardingByWhatsappNumber(whatsappNumber);
  const trainer = found?.isTrainer ? found : undefined;
  const user = trainer?.id ?? null;
  const isOnboarded = trainer ? isOnboardingCompleted(trainer.onboardingStep) : false;

  logger.info("verifyTrainerOtp: verified", { otpId: record.id, userId: user, isOnboarded });
  return {
    whatsappNumber,
    verificationToken: issueTrainerVerificationToken({ whatsappNumber, user, isOnboarded }),
    expiresInSeconds: env.TRAINER_VERIFICATION_TOKEN_TTL_SECONDS,
  };
}
