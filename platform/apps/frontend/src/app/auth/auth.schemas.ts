import { z } from "zod";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, phoneSchema } from "@trainerr/types";

// FE form schemas (local by design). Shared sub-schemas are reused as-is;
// only form-only concerns (confirm password) are added here.
export const loginFormSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, "Enter your password"),
});
export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const requestOtpFormSchema = z.object({ phone: phoneSchema });
export type RequestOtpFormValues = z.infer<typeof requestOtpFormSchema>;

export const setPasswordFormSchema = z
  .object({
    otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `At least ${PASSWORD_MIN_LENGTH} characters`)
      .max(PASSWORD_MAX_LENGTH, `At most ${PASSWORD_MAX_LENGTH} characters`),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });
export type SetPasswordFormValues = z.infer<typeof setPasswordFormSchema>;
