import { z } from "zod";
import { normalizePhone } from "./recipient";

// E.164: +<country><number>, no spaces (schema.js users.whatsapp_number convention).
export const E164_REGEX = /^\+[1-9]\d{6,14}$/;

// Accepts any common way of typing a number (default region IN) and OUTPUTS
// E.164, so every route stores/looks up the same key. Invalid numbers are rejected here,
// before any OTP is generated.
export const phoneSchema = z.string().transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (!normalized) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid phone number, e.g. +919876543210" });
    return z.NEVER;
  }
  return normalized;
});
