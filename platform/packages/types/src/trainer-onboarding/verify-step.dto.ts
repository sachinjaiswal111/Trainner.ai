import { z } from "zod";
import { emailSchema } from "../common/email.schema";
import { passwordSchema } from "../common/password.schema";

// Onboarding step 1 (Verify). The WhatsApp OTP verify creates the users row and signs
// the trainer in; this step then saves the email + the login password on it.
// GET + PUT /trainer-onboarding/steps/verify both return VerifyStepData.
export interface VerifyStepData {
  whatsappNumber: string;
  email: string | null;
  hasPassword: boolean; // the password itself is never returned
}

// `password` is required until one is set (backend: VALIDATION_FAILED if missing);
// omit it afterwards to keep the current one.
export const saveVerifyStepDto = z.object({ email: emailSchema, password: passwordSchema.optional() });
export type SaveVerifyStepDto = z.infer<typeof saveVerifyStepDto>;
