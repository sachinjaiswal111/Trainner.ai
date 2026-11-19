// The stable, machine-readable half of an API error. `@trainerr/http` puts it on
// the wire next to the human `message`.
//
// Two rules:
//  1. The `message` may be reworded at any time; the `code` may NOT. Anything a
//     client needs to RECOGNISE must carry a code - clients branch on code,
//     never on message text.
//  2. One code per distinct CAUSE, not per message.
//
// Lives here (not in @trainerr/http) because the frontend must import it and may
// not depend on a server-only package.
export const API_ERROR_CODE = {
  INTERNAL_ERROR: "INTERNAL_ERROR",
  VALIDATION_FAILED: "VALIDATION_FAILED",
  ROUTE_NOT_FOUND: "ROUTE_NOT_FOUND",
  NOT_FOUND: "NOT_FOUND", // 404 - the route exists but the record in the path doesn't (e.g. an unknown stateId)
  AUTH_REQUIRED: "AUTH_REQUIRED",
  AUTH_TOKEN_INVALID: "AUTH_TOKEN_INVALID",
  AUTH_REFRESH_INVALID: "AUTH_REFRESH_INVALID",
  OTP_INVALID: "OTP_INVALID",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS", // wrong number/password - deliberately not which one
  OTP_EXPIRED: "OTP_EXPIRED",
  OTP_TOO_MANY_ATTEMPTS: "OTP_TOO_MANY_ATTEMPTS",
  OTP_RESEND_COOLDOWN: "OTP_RESEND_COOLDOWN",
  WHATSAPP_DELIVERY_FAILED: "WHATSAPP_DELIVERY_FAILED",
  EMAIL_DELIVERY_FAILED: "EMAIL_DELIVERY_FAILED",
  FORBIDDEN: "FORBIDDEN",
  ALREADY_REGISTERED: "ALREADY_REGISTERED", // 409 - email or WhatsApp number has an account; log in instead
  USER_NOT_REGISTERED: "USER_NOT_REGISTERED", // 404 - OTP login for a number with no account; sign up instead
  FILE_UPLOAD_FAILED: "FILE_UPLOAD_FAILED", // 503 - file storage (S3) rejected / unreachable; retry
  ONBOARDING_INCOMPLETE: "ONBOARDING_INCOMPLETE", // 400 - a required onboarding section is missing; errors[] = OnboardingIncompleteItem
  TEACHING_SKILL_IN_USE: "TEACHING_SKILL_IN_USE", // 409 - a removed teaching skill is still used by entries; errors[] = TeachingSkillInUse
} as const;
export type ApiErrorCode = (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE];
