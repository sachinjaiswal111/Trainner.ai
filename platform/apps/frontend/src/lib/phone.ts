import { z } from "zod";

// Indian WhatsApp numbers, typed without the +91 prefix (shown as a fixed prefix in the UI).
// Used by every WhatsApp form: onboarding step 1 and buyer/trainer login.
export const INDIA_DIAL_CODE = "+91";
export const INDIAN_MOBILE_LENGTH = 10;

export const indianMobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");

export const toE164 = (mobile: string) => `${INDIA_DIAL_CODE}${mobile}`;

// "+919102941770" -> "+91 9102941770"
export const formatWhatsapp = (e164: string) =>
  e164.startsWith(INDIA_DIAL_CODE) ? `${INDIA_DIAL_CODE} ${e164.slice(INDIA_DIAL_CODE.length)}` : e164;

// onChange filter for a mobile <input>: digits only, max 10.
export const onlyMobileDigits = (value: string) => value.replace(/\D/g, "").slice(0, INDIAN_MOBILE_LENGTH);
