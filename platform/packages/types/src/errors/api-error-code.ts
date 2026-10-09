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
} as const;
export type ApiErrorCode = (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE];
