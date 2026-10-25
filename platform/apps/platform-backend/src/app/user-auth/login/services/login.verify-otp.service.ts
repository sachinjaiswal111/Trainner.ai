import { usersRepository } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, type UserOtpLoginDto, type UserSessionInfo } from "@trainerr/types";
import { logger } from "../../../../logger";
import { verifyOtp } from "../../../../otp";
import { getUserRole, toUserSessionInfo } from "../../utils/user-account";

// OTP login step 2: WhatsApp number + code -> session. Only user_login codes
// are read, so a registration or trainer-verification code can't sign anyone in.
export async function loginWithOtp({ whatsappNumber, code }: UserOtpLoginDto): Promise<UserSessionInfo> {
  logger.info("loginWithOtp: start");

  // Throws OTP_INVALID / OTP_EXPIRED / OTP_TOO_MANY_ATTEMPTS; consumes the code on success.
  await verifyOtp({ recipient: whatsappNumber, purpose: OTP_PURPOSE.USER_LOGIN, code });

  // Re-read AFTER the code: the account may have changed since it was requested.
  const user = await usersRepository.findUserAuthByWhatsappNumber(whatsappNumber);
  const role = user ? getUserRole(user) : null;
  if (!user || !role) throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);

  const session = toUserSessionInfo(user, role);
  logger.info("loginWithOtp: success", { userId: user.id, role });
  return session;
}
