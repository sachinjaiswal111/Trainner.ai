import { safeEqual } from "@trainerr/crypto";
import { authOtpsRepository } from "@trainerr/dal";
import { BadRequestError, TooManyRequestsError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";
import { env } from "../config/env.config";
import { logger } from "../logger";
import type { VerifyOtpInput } from "./otp.types";

// One generic message for "no code", "wrong code" and "already used" so a
// response never tells an attacker which of the three happened.
const invalid = () => new BadRequestError("Invalid or expired code", API_ERROR_CODE.OTP_INVALID);
const tooMany = () => new TooManyRequestsError("Too many attempts - request a new code", API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);

// Checks and consumes a one-time code. Resolves (void) on success and throws
// otherwise; what success MEANS (start a session, change a password...) is the
// calling feature's job. Every DB step is one atomic statement, so concurrent
// requests can neither exceed the attempt limit nor use a code twice - no
// transaction needed.
export async function verifyOtp({ recipient, purpose, code }: VerifyOtpInput): Promise<void> {
  logger.info("verifyOtp: start", { purpose });

  // Filtered by purpose, so a code issued for another use case is never found here.
  const record = await authOtpsRepository.findLatestUnconsumedOtp(recipient, purpose);
  if (!record) throw invalid();

  // Reported separately from OTP_INVALID so the FE can offer "request a new code".
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new BadRequestError("This code has expired - request a new one", API_ERROR_CODE.OTP_EXPIRED);
  }

  // The attempt is counted BEFORE comparing: check-and-increment is one UPDATE,
  // so parallel guesses can't slip past OTP_MAX_ATTEMPTS. undefined = no attempt left.
  const attempts = await authOtpsRepository.reserveOtpAttempt(record.id, env.OTP_MAX_ATTEMPTS);
  

  if (attempts === undefined) throw tooMany();

  // Constant-time compare so response timing doesn't leak how many digits matched.
  // (Codes are plaintext in V1 - see auth_otps; hash before production.)
  if (!safeEqual(code, record.code)) {
    logger.warn("verifyOtp: wrong code", { purpose, otpId: record.id, attempts });
    // The last allowed wrong guess already says "too many" so the user stops retrying.
    throw attempts >= env.OTP_MAX_ATTEMPTS ? tooMany() : invalid();
  }

  // Conditional UPDATE: if a concurrent request with the same code consumed it
  // first, this one loses - a code can never be used twice (replay-safe).
  if (!(await authOtpsRepository.consumeOtp(record.id))) throw invalid();

  logger.info("verifyOtp: verified", { purpose, otpId: record.id });
}
