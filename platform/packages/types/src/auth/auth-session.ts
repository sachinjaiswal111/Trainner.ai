import type { AdminRole } from "@trainerr/permissions";

// GET /auth/me (and embedded in every auth response).
export interface AdminMe {
  userId: number;
  adminId: number;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
}

// Response of login / password-set / refresh. The refresh token travels ONLY
// as an httpOnly cookie, never in the body.
export interface AuthSession {
  accessToken: string;
  admin: AdminMe;
}
