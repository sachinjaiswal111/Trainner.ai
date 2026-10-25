import { API_ERROR_CODE, type AdminLoginDto, type AdminOtpRequested, type RequestOtpDto } from "@trainerr/types";
import { dummyError, dummyRespond } from "../dummy-client";
import { DUMMY_OTP, findAdminByEmail, toMe } from "../dummy-db";

// DUMMY admin auth - the ONLY dummy left (admin login is not wired yet; every
// trainer/buyer flow is on the real backend). Names/signatures = what
// `api/auth/login.api.ts` / `request-otp.api.ts` export; see need.api.ts.
// Note: /user/auth/me is real, so a dummy admin sign-in lasts only until reload.

// POST /auth/otp/request { email }  (admin)
export async function requestOtp(input: RequestOtpDto) {
  void input;
  return dummyRespond<AdminOtpRequested>(
    { expiresInSeconds: 300, resendAvailableInSeconds: 30 },
    `Code sent (dummy - use ${DUMMY_OTP})`,
  );
}

// POST /auth/admin-login { email, otp }  (admin) -> Me
export async function login({ email, otp }: AdminLoginDto) {
  const admin = findAdminByEmail(email);
  if (!admin || otp !== DUMMY_OTP) throw dummyError(400, "Wrong code", API_ERROR_CODE.OTP_INVALID);
  return dummyRespond(toMe(admin), "Signed in");
}
