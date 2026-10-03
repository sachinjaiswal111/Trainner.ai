import { z } from "zod";
import { emailSchema } from "../common/email.schema";

// Admin sign-in step 1: email a code to an admin. Always answers the same way
// (no account enumeration). Trainer WhatsApp OTPs have their own endpoint.
export const requestOtpDto = z.object({ email: emailSchema });
export type RequestOtpDto = z.infer<typeof requestOtpDto>;

// Identical for every email, admin or not.
export interface AdminOtpRequested {
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
}
