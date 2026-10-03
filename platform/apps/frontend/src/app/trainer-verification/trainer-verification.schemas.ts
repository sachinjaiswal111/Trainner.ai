import { z } from "zod";
import { OTP_LENGTH, OTP_REGEX, phoneSchema } from "@trainerr/types";

// FE form schemas (local by design); shared sub-schemas reused as-is.
export const whatsappNumberFormSchema = z.object({ whatsappNumber: phoneSchema });
export type WhatsappNumberFormValues = z.infer<typeof whatsappNumberFormSchema>;

export const trainerOtpFormSchema = z.object({
  otp: z.string().trim().regex(OTP_REGEX, `Enter the ${OTP_LENGTH}-digit code`),
});
export type TrainerOtpFormValues = z.infer<typeof trainerOtpFormSchema>;
