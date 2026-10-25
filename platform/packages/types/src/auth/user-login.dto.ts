import { z } from "zod";
import { otpSchema } from "../common/otp.schema";
import { phoneSchema } from "../common/phone.schema";

// Buyer + trainer login (POST /user/auth/login/*): WhatsApp number + password, or
// WhatsApp number + a WhatsApp OTP - the frontend picks one. Admins use email + OTP
// instead (admin.login.dto). Both answer UserSessionInfo + set the httpOnly
// session cookie, exactly like registration.

// Wrong number and wrong password get the SAME answer (INVALID_CREDENTIALS).
export const userPasswordLoginDto = z.object({
  whatsappNumber: phoneSchema,
  password: z.string().min(1, "Enter your password"),
});
export type UserPasswordLoginDto = z.infer<typeof userPasswordLoginDto>;

// Unknown number -> 404 USER_NOT_REGISTERED (FE offers sign-up). Not secret:
// registration already tells whether a number is taken.
export const requestUserOtpDto = z.object({ whatsappNumber: phoneSchema });
export type RequestUserOtpDto = z.infer<typeof requestUserOtpDto>;

export interface UserOtpRequested {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}

export const userOtpLoginDto = z.object({ whatsappNumber: phoneSchema, code: otpSchema });
export type UserOtpLoginDto = z.infer<typeof userOtpLoginDto>;
