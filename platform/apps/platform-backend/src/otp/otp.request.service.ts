import { generateNumericCode } from "@trainerr/crypto";
import { authOtpsRepository, withTransaction } from "@trainerr/dal";
import { ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, OTP_LENGTH, type ApiErrorCode } from "@trainerr/types";
import { env } from "../config/env.config";
import { logger } from "../logger";
import { otpSenders } from "./channels";
import { OTP_CHANNEL, type OtpChannel, type RequestOtpInput, type RequestOtpResult } from "./otp.types";

// The 503 tells the user WHICH channel failed, so the FE can say "email" vs "WhatsApp".
const DELIVERY_FAILURE: Record<OtpChannel, { message: string; code: ApiErrorCode }> = {
  [OTP_CHANNEL.EMAIL]: {
    message: "We could not email the code. Please try again.",
    code: API_ERROR_CODE.EMAIL_DELIVERY_FAILED,
  },
  [OTP_CHANNEL.WHATSAPP]: {
    message: "We could not send the code on WhatsApp. Please try again.",
    code: API_ERROR_CODE.WHATSAPP_DELIVERY_FAILED,
  },
};

// Issues and delivers a one-time code. Knows nothing about WHO the recipient is
// (admin? existing user?) - that check stays in the calling feature service,
// so each use case keeps its own rules (e.g. no enumeration for admin login).
export async function requestOtp({ recipient, channel, purpose }: RequestOtpInput): Promise<RequestOtpResult> {
  // recipient is deliberately not logged (personal data); otpId is enough to trace.
  logger.info("requestOtp: start", { channel, purpose });

  // crypto randomInt inside - Math.random would make codes predictable.
  const code = generateNumericCode(OTP_LENGTH);

  // Cooldown check + void old + insert new run in ONE transaction behind a
  // per-recipient+purpose advisory lock: parallel requests queue on the lock,
  // so exactly one passes the cooldown and inserts; the rest see its row and
  // get "cooldown". The send stays OUTSIDE: a slow provider must not hold the
  // lock or a DB connection.
  const issued = await withTransaction(async (tx) => {
    // FIRST statement, so everything below runs serialized for this recipient+purpose.
    await authOtpsRepository.lockRecipientPurpose(recipient, purpose, tx);

    // Read through `tx` so it sees rows committed by whoever held the lock before us.
    const latest = await authOtpsRepository.findLatestUnconsumedOtp(recipient, purpose, tx);
    if (latest) {
      const waitMs = latest.createdAt.getTime() + env.OTP_RESEND_COOLDOWN_SECONDS * 1000 - Date.now();
      if (waitMs > 0) {
        // Rounded up so the FE countdown never reaches 0 before a resend is allowed.
        return { status: "cooldown" as const, retryAfterSeconds: Math.ceil(waitMs / 1000) };
      }
    }

    // Void + insert together, so only the newest code is ever valid (also
    // enforced by the one_active_otp partial unique index).
    await authOtpsRepository.consumeAllOtps(recipient, purpose, tx);
    const otp = await authOtpsRepository.insertOtp(
      { recipient, purpose, code, expiresAt: new Date(Date.now() + env.OTP_TTL_SECONDS * 1000) },
      tx,
    );
    return { status: "issued" as const, otp };
  });

  // A cooldown is RETURNED, not thrown, so the caller decides between a silent
  // 200 and a 429 with a countdown.
  if (issued.status === "cooldown") {
    logger.info("requestOtp: within resend cooldown", { channel, purpose, retryAfterSeconds: issued.retryAfterSeconds });
    return issued;
  }
  const { otp } = issued;

  try {
    await otpSenders[channel].send({ recipient, code, purpose, ttlSeconds: env.OTP_TTL_SECONDS });
  } catch (err) {
    // Void the undelivered code: nobody received it, so it must not stay
    // guessable, and voiding it lifts the cooldown so the user can retry at once.
    try {
      await authOtpsRepository.consumeOtp(otp.id);
    } catch {
      // Own try/catch so a DB hiccup here can't replace the channel-specific 503
      // below with a generic 500. The code still expires via its TTL. Only otpId
      // is logged - never the code or recipient.
      logger.error("requestOtp: failed to void undelivered code", { otpId: otp.id });
    }
    logger.error("requestOtp: delivery failed", {
      channel,
      purpose,
      otpId: otp.id,
      // Provider errors never contain the code (see the package error classes).
      reason: err instanceof Error ? err.message : String(err),
    });
    throw new ServiceUnavailableError(DELIVERY_FAILURE[channel].message, DELIVERY_FAILURE[channel].code);
  }

  logger.info("requestOtp: sent", { channel, purpose, otpId: otp.id });
  return {
    status: "sent",
    expiresInSeconds: env.OTP_TTL_SECONDS,
    resendAvailableInSeconds: env.OTP_RESEND_COOLDOWN_SECONDS,
  };
}
