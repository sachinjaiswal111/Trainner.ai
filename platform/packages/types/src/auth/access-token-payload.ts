import type { AdminRole } from "@trainerr/permissions";

export interface AccessTokenPayload {
  userId: number;
  adminId: number;
  role: AdminRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
