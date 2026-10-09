import type { UserRole } from "@trainerr/permissions";

// GET /auth/me - the signed-in account, any role. Also the response of every
// sign-in (admin login, trainer WhatsApp OTP verify), which sets the httpOnly
// session cookie. 401 = not signed in. The frontend never sees a token: it
// routes on this - role -> home page, trainers' `onboardingStep` -> where to resume.
export interface Me {
  userId: number;
  role: UserRole;
  name: string | null;
  email: string | null;
  whatsappNumber: string | null;
  // Trainers only (null otherwise). 1..7 = the step to resume; > 7 = onboarding finished.
  onboardingStep: number | null;
}
