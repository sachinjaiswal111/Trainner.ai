import { z } from "zod";

// Emails are stored and compared lowercased (admins.email, users.email).
export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
