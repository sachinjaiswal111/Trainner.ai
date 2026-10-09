import { adminsRepository } from "@trainerr/dal";
import { UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";
import { logger } from "../../../logger";
import { buildSession, type IssuedSession } from "./auth.session.service";
import { verifyRefreshToken } from "./auth.tokens.service";

// Rotates both tokens. Rejects a refresh token whose tokenVersion is stale
// (users.token_version was bumped since it was issued).
export async function refreshSession(refreshToken: string | undefined): Promise<IssuedSession> {
  const invalid = () => new UnauthorizedError("Session expired - please log in again", API_ERROR_CODE.AUTH_REFRESH_INVALID);
  if (!refreshToken) throw invalid();

  let payload: ReturnType<typeof verifyRefreshToken>;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw invalid();
  }

  const admin = await adminsRepository.findAdminAuthByUserId(payload.userId);
  if (!admin || admin.tokenVersion !== payload.tokenVersion) {
    logger.warn("refreshSession: stale or unknown session", { userId: payload.userId });
    throw invalid();
  }
  return buildSession(admin);
}
