import { generateNumericCode } from "@trainerr/crypto";
import { adminsRepository, authOtpsRepository, withTransaction } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import { ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, OTP_LENGTH, type AdminOtpRequested, type RequestOtpDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { email as emailSender } from "../../../utils/email";
import { buildAdminOtpEmail } from "../utils/admin-otp-email";

// Admin sign-in step 1. Resolves identically for unknown emails and within the
// resend cooldown, so the response never reveals whether an email belongs to
// an admin. The one exception is a failed delivery to a real admin (503): the
// code is voided and the failure reported - an OTP is never reported as sent.
export async function requestOtp({ email }: RequestOtpDto): Promise<AdminOtpRequested> {
  const purpose = OTP_PURPOSE.ADMIN_LOGIN;
  const response: AdminOtpRequested = {
    expiresInSeconds: env.OTP_TTL_SECONDS,
    resendAvailableInSeconds: env.OTP_RESEND_COOLDOWN_SECONDS,
  };
  logger.info("requestOtp: start");

  const admin = await adminsRepository.findAdminAuthByEmail(email);
  if (!admin) {
    logger.info("requestOtp: no admin for email, skipping");
    return response;
  }

  const latest = await authOtpsRepository.findLatestUnconsumedOtp(email, purpose);
  if (latest && Date.now() - latest.createdAt.getTime() < env.OTP_RESEND_COOLDOWN_SECONDS * 1000) {
    logger.info("requestOtp: within resend cooldown, skipping", { adminId: admin.adminId });
    return response;
  }

  const code = generateNumericCode(OTP_LENGTH);
  // Only the newest code is ever valid.
  const otp = await withTransaction(async (tx) => {
    await authOtpsRepository.consumeAllOtps(email, purpose, tx);
    return authOtpsRepository.insertOtp(
      { recipient: email, purpose, code, expiresAt: new Date(Date.now() + env.OTP_TTL_SECONDS * 1000) },
      tx,
    );
  });

  try {
    await emailSender.send(buildAdminOtpEmail(email, code, env.OTP_TTL_SECONDS));
  } catch (err) {
    // Void the undelivered code: it can't be guessed and the cooldown doesn't block a retry.
    await authOtpsRepository.consumeOtp(otp.id);
    logger.error("requestOtp: email delivery failed", {
      adminId: admin.adminId,
      otpId: otp.id,
      reason: err instanceof Error ? err.message : String(err),
    });
    throw new ServiceUnavailableError("We could not email the sign-in code. Please try again.", API_ERROR_CODE.EMAIL_DELIVERY_FAILED);
  }

  logger.info("requestOtp: sent", { adminId: admin.adminId, otpId: otp.id });
  return response;
}
