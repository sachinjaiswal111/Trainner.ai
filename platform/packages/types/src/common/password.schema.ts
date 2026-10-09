import { z } from "zod";

// Buyer/trainer passwords (set at onboarding step 1). 72 = bcrypt's input limit.
export const PASSWORD_MIN_LENGTH = 8;
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(72, "Use at most 72 characters");
