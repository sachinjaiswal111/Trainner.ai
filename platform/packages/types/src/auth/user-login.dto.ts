import { z } from "zod";
import { otpSchema } from "../common/otp.schema";
import { phoneSchema } from "../common/phone.schema";

// Buyer + trainer login (one page, one role per account): WhatsApp number + password,
// or WhatsApp number + a WhatsApp OTP. Admins use email + OTP instead (admin.login.dto).
// Every login answers Me + sets the httpOnly session cookie. Failures are GENERIC
// (OTP_INVALID / INVALID_CREDENTIALS) - never reveal whether the number has an account.

export const userPasswordLoginDto = z.object({
  whatsappNumber: phoneSchema,
  password: z.string().min(1, "Enter your password"),
});
export type UserPasswordLoginDto = z.infer<typeof userPasswordLoginDto>;

// Same answer whether or not the number has an account (no enumeration).
export const requestUserOtpDto = z.object({ whatsappNumber: phoneSchema });
export type RequestUserOtpDto = z.infer<typeof requestUserOtpDto>;

export interface UserOtpRequested {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export const userOtpLoginDto = z.object({ whatsappNumber: phoneSchema, otp: otpSchema });
export type UserOtpLoginDto = z.infer<typeof userOtpLoginDto>;
