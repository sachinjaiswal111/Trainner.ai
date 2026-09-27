import { z } from "zod";
import { phoneSchema } from "../common/phone.schema";

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt only uses the first 72 bytes of the input.
export const PASSWORD_MAX_LENGTH = 72;

export const setPasswordDto = z.object({
  phone: phoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH),
});
export type SetPasswordDto = z.infer<typeof setPasswordDto>;
