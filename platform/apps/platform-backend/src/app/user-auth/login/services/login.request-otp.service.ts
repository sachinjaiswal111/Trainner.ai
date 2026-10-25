import { usersRepository } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { AppError, NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE, type RequestUserOtpDto, type UserOtpRequested } from "@trainerr/types";
import { logger } from "../../../../logger";
import { OTP_CHANNEL, requestOtp } from "../../../../otp";
import { getUserRole } from "../../utils/user-account";

// OTP login step 1: send a WhatsApp code to an EXISTING account's number.
// Unknown number -> 404 (user decision: registration already reveals whether a
// number is taken, so a silent 200 would hide nothing and only confuse the user).
// Purpose and channel are hardcoded - never taken from the body.
export async function requestLoginOtp({ whatsappNumber }: RequestUserOtpDto): Promise<UserOtpRequested> {
  logger.info("requestLoginOtp: start");

  const user = await usersRepository.findUserAuthByWhatsappNumber(whatsappNumber);
  if (!user || !getUserRole(user)) {
    throw new NotFoundError("No account with this WhatsApp number - please sign up", API_ERROR_CODE.USER_NOT_REGISTERED);
  }

  const result = await requestOtp({ recipient: whatsappNumber, channel: OTP_CHANNEL.WHATSAPP, purpose: OTP_PURPOSE.USER_LOGIN });
  if (result.status === "cooldown") {
    // 429 with the wait (not silent): the FE shows a resend countdown.
    const detail = { retryAfterSeconds: result.retryAfterSeconds };
    throw new AppError("Please wait before requesting a new code", 429, [detail], API_ERROR_CODE.OTP_RESEND_COOLDOWN);
  }
  return { expiresInSeconds: result.expiresInSeconds, resendAvailableInSeconds: result.resendAvailableInSeconds };
}
