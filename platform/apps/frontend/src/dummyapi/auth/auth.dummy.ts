import { API_ERROR_CODE, type AdminLoginDto, type AdminOtpRequested, type RequestOtpDto } from "@trainerr/types";
import { isAdminRole } from "@trainerr/permissions";
import { dummyError, dummyRespond } from "../dummy-client";
import { DUMMY_OTP, SEED_USERS, closeSession, openSession, requireCurrentUser, users, type SeedUserKey } from "../dummy-db";

// DUMMY auth backend. Names/signatures = what `api/auth/*.api.ts` will export;
// endpoints and contracts are listed in need.api.ts.

// GET /auth/me  (session cookie) -> Me; 401 = not signed in
export async function getMe() {
  return dummyRespond(requireCurrentUser());
}

// POST /auth/logout
export async function logout() {
  closeSession();
  return dummyRespond(null, "Signed out");
}

// POST /auth/otp/request { email }  (admin)
export async function requestOtp(input: RequestOtpDto) {
  void input;
  return dummyRespond<AdminOtpRequested>(
    { expiresInSeconds: 300, resendAvailableInSeconds: 30 },
    `Code sent (dummy - use ${DUMMY_OTP})`,
  );
}

// POST /auth/admin-login { email, otp }  (admin) -> Me + sets the session cookie
export async function login({ email, otp }: AdminLoginDto) {
  const admin = users.all().find((u) => isAdminRole(u.role) && u.email === email.toLowerCase());
  if (!admin || otp !== DUMMY_OTP) throw dummyError(400, "Wrong code", API_ERROR_CODE.OTP_INVALID);
  return dummyRespond(openSession(admin), "Signed in");
}

// DEV ONLY (no real endpoint): sign in as a seeded account, e.g. /?as=buyer.
export function devSignInAs(key: string | null): void {
  if (key && key in SEED_USERS) openSession(SEED_USERS[key as SeedUserKey]);
}
