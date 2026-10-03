import { z } from "zod";

// Every OTP flow (admin email sign-in, trainer WhatsApp verification) uses
// 6-digit numeric codes.
export const OTP_LENGTH = 6;
export const OTP_REGEX = /^\d{6}$/; // keep in sync with OTP_LENGTH
export const otpSchema = z.string().trim().regex(OTP_REGEX, `OTP must be ${OTP_LENGTH} digits`);
