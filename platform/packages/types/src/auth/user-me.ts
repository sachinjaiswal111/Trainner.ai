import type { RegisterRole } from "./user-register.dto";

// GET /user/auth/me - the signed-in trainer/buyer, read ONLY from the session
// cookie's JWT (no DB call). Also the exact JWT payload. Values are a snapshot
// from sign-in, EXCEPT onboardingStep: every endpoint that moves the step
// re-issues the cookie (user decision: step in the token, not read from the DB).
// 401 AUTH_REQUIRED = no cookie, AUTH_TOKEN_INVALID = bad/expired.
export interface UserMe {
  userId: number;
  email: string | null;
  // E.164
  whatsappNumber: string;
  role: RegisterRole;
  // users.onboarding_step: 1..7 = step to resume, 8 = finished (buyers: column default 1).
  onboardingStep: number;
}
