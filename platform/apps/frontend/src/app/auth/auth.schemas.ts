import { z } from "zod";
import { OTP_LENGTH, OTP_REGEX, emailSchema } from "@trainerr/types";
import { indianMobileSchema } from "@/lib/phone";

// FE form schemas (local by design). Shared sub-schemas are reused as-is.
export const adminEmailFormSchema = z.object({ email: emailSchema });
export type AdminEmailFormValues = z.infer<typeof adminEmailFormSchema>;

export const adminOtpFormSchema = z.object({
  otp: z.string().trim().regex(OTP_REGEX, `Enter the ${OTP_LENGTH}-digit code`),
});
export type AdminOtpFormValues = z.infer<typeof adminOtpFormSchema>;

// Buyer/trainer login (/login): WhatsApp number + password, or number -> code.
export const userPasswordLoginFormSchema = z.object({
  mobile: indianMobileSchema,
  password: z.string().min(1, "Enter your password"),
});
export type UserPasswordLoginFormValues = z.infer<typeof userPasswordLoginFormSchema>;

export const userOtpRequestFormSchema = z.object({ mobile: indianMobileSchema });
export type UserOtpRequestFormValues = z.infer<typeof userOtpRequestFormSchema>;
