import { safeEqual } from "@trainerr/crypto";
import { adminsRepository, authOtpsRepository } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { BadRequestError, TooManyRequestsError } from "@trainerr/http";
import { API_ERROR_CODE, type AdminLoginDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { buildSession, type IssuedSession } from "./auth.session.service";

const invalid = () => new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
const tooMany = () => new TooManyRequestsError("Too many attempts - request a new code", API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);

// Admin sign-in step 2: email + emailed OTP -> session. Only admin_login OTPs
// are read, so a trainer WhatsApp code can never sign an admin in. An unknown
// email fails exactly like a wrong code (no enumeration). Every step is one
// atomic statement: concurrent guesses can't exceed the attempt limit
// (reserveOtpAttempt) and a code can't be used twice (consumeOtp).
export async function login({ email, otp }: AdminLoginDto): Promise<IssuedSession> {
  logger.info("login: start");

  const record = await authOtpsRepository.findLatestUnconsumedOtp(email, OTP_PURPOSE.ADMIN_LOGIN);
  if (!record) throw invalid();
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestError("This code has expired - request a new one", API_ERROR_CODE.OTP_EXPIRED);
  }

  // Count the attempt BEFORE comparing.
  const attempts = await authOtpsRepository.reserveOtpAttempt(record.id, env.OTP_MAX_ATTEMPTS);
  if (attempts === undefined) throw tooMany();

  // Plaintext codes (V1); the comparison is still constant-time.
  if (!safeEqual(otp, record.code)) {
    logger.warn("login: wrong code", { otpId: record.id, attempts });
    throw attempts >= env.OTP_MAX_ATTEMPTS ? tooMany() : invalid();
  }

  // A concurrent request with the same code loses the race here (replay).
  if (!(await authOtpsRepository.consumeOtp(record.id))) throw invalid();

  // Re-read: the admin may have been removed since the code was issued.
  const admin = await adminsRepository.findAdminAuthByEmail(email);
  if (!admin) throw invalid();

  logger.info("login: success", { adminId: admin.adminId });
  return buildSession(admin);
}
