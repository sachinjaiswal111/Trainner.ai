import { generateNumericCode, hmacSha256Hex } from "@trainerr/crypto";
import { adminsRepository, authOtpsRepository, withTransaction } from "@trainerr/dal";
import { OTP_PURPOSE } from "@trainerr/enums";
import type { RequestOtpDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { logger } from "../../../logger";
import { whatsapp } from "../../../utils/whatsapp";

export function hashOtp(code: string): string {
  return hmacSha256Hex(code, env.OTP_HASH_SECRET);
}

// Always resolves the same way whatever happens, so the response never reveals
// whether a phone belongs to an admin (no account enumeration). An OTP is sent
// only when it is actually usable:
//  - password_set   → the admin has no password yet (first login)
//  - password_reset → the admin already has a password
export async function requestOtp({ phone, purpose }: RequestOtpDto): Promise<void> {
  logger.info("requestOtp: start", { purpose });

  const admin = await adminsRepository.findAdminAuthByPhone(phone);
  if (!admin) {
    logger.info("requestOtp: no admin for phone, skipping");
    return;
  }
  const hasPassword = admin.passwordHash !== null;
  if ((purpose === OTP_PURPOSE.PASSWORD_SET && hasPassword) || (purpose === OTP_PURPOSE.PASSWORD_RESET && !hasPassword)) {
    logger.info("requestOtp: purpose does not match account state, skipping", { adminId: admin.adminId, purpose });
    return;
  }

  const latest = await authOtpsRepository.findLatestUnconsumedOtp(phone, purpose);
  if (latest && Date.now() - latest.createdAt.getTime() < env.OTP_RESEND_COOLDOWN_SECONDS * 1000) {
    logger.info("requestOtp: within resend cooldown, skipping", { adminId: admin.adminId });
    return;
  }

  const code = generateNumericCode(6);
  // Only the newest code is ever valid.
  await withTransaction(async (tx) => {
    await authOtpsRepository.consumeAllOtps(phone, purpose, tx);
    await authOtpsRepository.insertOtp(
      { phone, purpose, codeHash: hashOtp(code), expiresAt: new Date(Date.now() + env.OTP_TTL_SECONDS * 1000) },
      tx,
    );
  });
  await whatsapp.sendOtp(phone, code, purpose);
  logger.info("requestOtp: sent", { adminId: admin.adminId, purpose });
}
