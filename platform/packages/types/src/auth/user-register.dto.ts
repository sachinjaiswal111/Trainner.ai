import { z } from "zod";
import { USER_ROLE } from "@trainerr/permissions";
import { emailSchema } from "../common/email.schema";
import { otpSchema } from "../common/otp.schema";
import { passwordSchema } from "../common/password.schema";
import { phoneSchema } from "../common/phone.schema";

// User (trainer/buyer) registration: POST /user/auth/register/request-otp then
// /verify. The OTP always goes to WhatsApp (recipient = whatsappNumber), never email.

// One role per account; admins are never created here.
export const REGISTER_ROLES = [USER_ROLE.TRAINER, USER_ROLE.BUYER] as const;
export type RegisterRole = (typeof REGISTER_ROLES)[number];

// The FULL registration form is validated before a code is sent, so the user
// fixes a bad email/password before receiving an OTP, not after typing it.
export const registerRequestOtpDto = z.object({
  whatsappNumber: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(REGISTER_ROLES),
});
export type RegisterRequestOtpDto = z.infer<typeof registerRequestOtpDto>;

export interface RegisterOtpRequested {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

// Same form again + the code: this body is what gets stored, so it is re-validated
// (before verifyOtp - a bad body never burns the code).
export const registerVerifyDto = registerRequestOtpDto.extend({ code: otpSchema });
export type RegisterVerifyDto = z.infer<typeof registerVerifyDto>;

// Response of every user sign-in (register /verify, login /password, login
// /verify-otp). The session JWT travels ONLY as the httpOnly cookie.
export interface UserSessionInfo {
  userId: number;
  // Normalized (trimmed + lowercased), as stored. Always set by registration;
  // null only for a users row created another way (users.email is nullable).
  email: string | null;
  // E.164
  whatsappNumber: string;
  role: RegisterRole;
  onboardingStep: number;
}
