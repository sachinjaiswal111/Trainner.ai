import { z } from "zod";
import { normalizeEmail } from "./recipient";

// Emails are stored and compared lowercased (admins.email, users.email, auth_otps.recipient).
// Normalized via the shared helper first so the format check runs on the stored form.
export const emailSchema = z.string().transform(normalizeEmail).pipe(z.string().email("Enter a valid email address").max(254));
