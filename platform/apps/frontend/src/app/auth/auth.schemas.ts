import { z } from "zod";
import { OTP_LENGTH, OTP_REGEX, emailSchema } from "@trainerr/types";

// FE form schemas (local by design). Shared sub-schemas are reused as-is.
export const adminEmailFormSchema = z.object({ email: emailSchema });
export type AdminEmailFormValues = z.infer<typeof adminEmailFormSchema>;

export const adminOtpFormSchema = z.object({
  otp: z.string().trim().regex(OTP_REGEX, `Enter the ${OTP_LENGTH}-digit code`),
});
export type AdminOtpFormValues = z.infer<typeof adminOtpFormSchema>;
