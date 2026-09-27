import { safeEqual } from "@trainerr/crypto";
import { adminsRepository, authOtpsRepository, usersRepository, withTransaction } from "@trainerr/dal";
import { OTP_PURPOSE, type OtpPurpose } from "@trainerr/enums";
import { BadRequestError, TooManyRequestsError } from "@trainerr/http";
import { API_ERROR_CODE, type SetPasswordDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { hashPassword } from "./auth.password.service";
import { hashOtp } from "./auth.request-otp.service";
import { buildSession, type IssuedSession } from "./auth.session.service";

// First-time password set AND password reset. The OTP proves possession of
// the phone. On success: stores the bcrypt hash, marks the phone verified,
// bumps token_version (kills every existing session) and logs the admin in.
export async function setPassword({ phone, otp, password }: SetPasswordDto): Promise<IssuedSession> {
  logger.info("setPassword: start");

  const admin = await adminsRepository.findAdminAuthByPhone(phone);
  // Same error as a wrong code - never reveal whether the phone is an admin.
  if (!admin) throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);

  const purpose: OtpPurpose = admin.passwordHash === null ? OTP_PURPOSE.PASSWORD_SET : OTP_PURPOSE.PASSWORD_RESET;
  const record = await authOtpsRepository.findLatestUnconsumedOtp(phone, purpose);
  if (!record) throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);

  if (record.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestError("This code has expired - request a new one", API_ERROR_CODE.OTP_EXPIRED);
  }
  if (record.attempts >= env.OTP_MAX_ATTEMPTS) {
    throw new TooManyRequestsError("Too many attempts - request a new code", API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);
  }

  if (!safeEqual(hashOtp(otp), record.codeHash)) {
    const attempts = await authOtpsRepository.incrementOtpAttempts(record.id);
    logger.warn("setPassword: wrong code", { adminId: admin.adminId, attempts });
    if (attempts >= env.OTP_MAX_ATTEMPTS) {
      throw new TooManyRequestsError("Too many attempts - request a new code", API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);
    }
    throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
  }

  const passwordHash = await hashPassword(password);
  const issued = await withTransaction(async (tx) => {
    // Consume first: a concurrent request with the same code loses the race here.
    const consumed = await authOtpsRepository.consumeOtp(record.id, tx);
    if (!consumed) throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
    const updatedUser = await usersRepository.setPasswordAndRevokeSessions(admin.userId, passwordHash, tx);
    if (!updatedUser) throw new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
    // Sign INSIDE the transaction: if issuing tokens fails, the password change
    // and OTP consumption roll back instead of leaving a half-done reset.
    return buildSession(admin, updatedUser.tokenVersion);
  });

  logger.info("setPassword: done", { adminId: admin.adminId, purpose });
  return issued;
}
