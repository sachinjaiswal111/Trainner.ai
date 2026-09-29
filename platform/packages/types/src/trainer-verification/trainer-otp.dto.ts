import { z } from "zod";
import { phoneSchema } from "../common/phone.schema";

// Trainer onboarding step 1 - WhatsApp number verification. Separate from
// admin auth: no account lookup, no session, no admin tokens.

export const TRAINER_OTP_LENGTH = 6;
export const TRAINER_OTP_REGEX = /^\d{6}$/; // keep in sync with TRAINER_OTP_LENGTH

export const requestTrainerOtpDto = z.object({ whatsappNumber: phoneSchema });
export type RequestTrainerOtpDto = z.infer<typeof requestTrainerOtpDto>;

export interface TrainerOtpRequested {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

// `errors[0]` of an OTP_RESEND_COOLDOWN (429) failure.
export interface TrainerOtpCooldownDetail {
  retryAfterSeconds: number;
}

export const verifyTrainerOtpDto = z.object({
  whatsappNumber: phoneSchema,
  otp: z.string().trim().regex(TRAINER_OTP_REGEX,`OTP must be ${TRAINER_OTP_LENGTH} digits`),
});
export type VerifyTrainerOtpDto = z.infer<typeof verifyTrainerOtpDto>;

// Short-lived proof that `whatsappNumber` was verified. Not a session - the
// next onboarding step's API verifies it.
export interface TrainerWhatsAppVerified {
  whatsappNumber: string;
  verificationToken: string;
  expiresInSeconds: number;
}
