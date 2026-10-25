import type { OtpPurpose } from "@trainerr/enums";

// Shared contract of the OTP module. Every channel and both services depend on
// these types only, so a new channel or use case can't drift from the others.

// How a code reaches the user. Provider choice (SES/WATI/console) is NOT made
// here - it is the @trainerr/email / @trainerr/whatsapp driver picked from .env.
export const OTP_CHANNEL = {
  EMAIL: "email",
  WHATSAPP: "whatsapp",
} as const;
export type OtpChannel = (typeof OTP_CHANNEL)[keyof typeof OTP_CHANNEL];

export interface OtpDelivery {
  recipient: string;
  code: string;
  // Lets a channel word the message per use case (admin login vs password reset).
  purpose: OtpPurpose;
  // Shown to the user ("expires in 5 minutes"), so it must match the stored expiry.
  ttlSeconds: number;
}

// One per channel. Must resolve ONLY when the provider accepted the message and
// throw otherwise - requestOtp voids the code on a throw, so an undelivered code
// is never reported as sent and never stays guessable.
export interface OtpSender {
  send(delivery: OtpDelivery): Promise<void>;
}

export interface RequestOtpInput {
  // Lowercased email or E.164 WhatsApp number - must be normalized by the DTO,
  // because the same value is the lookup key in auth_otps at verify time.
  recipient: string;
  channel: OtpChannel;
  // Keeps codes of different use cases apart: a code issued for one purpose can
  // never be verified for another.
  purpose: OtpPurpose;
}

// A cooldown is RETURNED, not thrown: each caller decides what it means
// (admin login answers 200 silently to avoid email enumeration; trainer/user
// flows answer 429 with a countdown).
export type RequestOtpResult =
  | { status: "sent"; expiresInSeconds: number; resendAvailableInSeconds: number }
  | { status: "cooldown"; retryAfterSeconds: number };

export interface VerifyOtpInput {
  recipient: string;
  purpose: OtpPurpose;
  code: string;
}
