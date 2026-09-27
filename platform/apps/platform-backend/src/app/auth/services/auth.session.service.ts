import type { AdminAuthRecord } from "@trainerr/dal";
import type { AuthSession } from "@trainerr/types";
import { serializeAdminMe } from "../utils/serialize-admin";
import { issueTokens } from "./auth.tokens.service";

export interface IssuedSession {
  session: AuthSession;
  // Travels ONLY as an httpOnly cookie - the controller sets it.
  refreshToken: string;
}

export function buildSession(admin: AdminAuthRecord, tokenVersion = admin.tokenVersion): IssuedSession {
  const { accessToken, refreshToken } = issueTokens(
    { userId: admin.userId, adminId: admin.adminId, role: admin.role },
    tokenVersion,
  );
  return { session: { accessToken, admin: serializeAdminMe(admin) }, refreshToken };
}
