import { z } from "zod";
import { emailSchema, passwordSchema } from "@trainerr/types";
import { indianMobileSchema } from "@/lib/phone";

// FE form schemas (local by design); shared sub-schemas reused as-is.

// Step 1, before the code is sent: email + WhatsApp number + the login password.
export const verifyDetailsFormSchema = z.object({ email: emailSchema, mobile: indianMobileSchema, password: passwordSchema });
export type VerifyDetailsFormValues = z.infer<typeof verifyDetailsFormSchema>;

