import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

// One normalizer per recipient kind, used by emailSchema/phoneSchema and so by
// BOTH the OTP request and verify DTOs. The normalized value is the lookup key
// in auth_otps, so request and verify must produce byte-identical strings - a
// code requested for " A@x.com" must be found when verifying "a@x.com".

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

// Numbers typed without a country code are Indian by default (current market).
export const DEFAULT_PHONE_REGION: CountryCode = "IN";

// Returns E.164 (e.g. "+919876543210") or null when the number is not valid.
// libphonenumber (not a regex) so "98765 43210", "09876543210" and
// "+91 98765-43210" all become the same key and impossible numbers are rejected.
export function normalizePhone(value: string, region: CountryCode = DEFAULT_PHONE_REGION): string | null {
  const parsed = parsePhoneNumberFromString(value.trim(), region);
  // isValid() checks real numbering plans (length + prefix), not just digits.
  return parsed?.isValid() ? parsed.number : null;
}
