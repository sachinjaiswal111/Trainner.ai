import { usersRepository } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { AppError } from "@trainerr/http";
import { API_ERROR_CODE, type RegisterOtpRequested, type RegisterRequestOtpDto } from "@trainerr/types";
import { logger } from "../../../../logger";
import { OTP_CHANNEL, requestOtp } from "../../../../otp";
import { alreadyRegistered } from "../../utils/already-registered";

// Registration step 1: the whole form was already validated by the DTO. Refuse
// existing accounts, then send a WhatsApp code to the number. Purpose and
// channel are hardcoded - never taken from the body.
export async function requestRegisterOtp({ whatsappNumber, email }: RegisterRequestOtpDto): Promise<RegisterOtpRequested> {
  logger.info("requestRegisterOtp: start");

  // Friendly early answer only; the unique constraints at insert are the real guarantee.
  if (await usersRepository.existsUserByEmailOrWhatsappNumber(email, whatsappNumber)) throw alreadyRegistered();

  const result = await requestOtp({ recipient: whatsappNumber, channel: OTP_CHANNEL.WHATSAPP, purpose: OTP_PURPOSE.REGISTER });
  if (result.status === "cooldown") {
    // 429 with the wait (not silent): the FE shows a resend countdown.
    const detail = { retryAfterSeconds: result.retryAfterSeconds };
    throw new AppError("Please wait before requesting a new code", 429, [detail], API_ERROR_CODE.OTP_RESEND_COOLDOWN);
  }
  return { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds };
}
