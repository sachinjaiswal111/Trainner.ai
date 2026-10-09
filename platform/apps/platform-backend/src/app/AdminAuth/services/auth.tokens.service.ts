import jwt from "jsonwebtoken";
import { ADMIN_ROLES } from "@trainerr/permissions";
import type { AccessTokenPayload, AuthTokens } from "@trainerr/types";
import { env } from "../../../config/env.config";

interface RefreshPayload { userId: number; tokenVersion: number }

// Access token: RS256, short-lived. Other services can verify it with only the
// PUBLIC key. Refresh token: HS256, long-lived, carries tokenVersion which
// /auth/refresh checks against the DB (bump it to revoke every session).
export function issueTokens(payload: AccessTokenPayload, tokenVersion: number): AuthTokens {
  const accessToken = jwt.sign(
    { userId: payload.userId, adminId: payload.adminId, role: payload.role } satisfies AccessTokenPayload,
    env.JWT_ACCESS_PRIVATE_KEY,
    { algorithm: "RS256", expiresIn: env.ACCESS_TOKEN_TTL_SECONDS },
  );
  const refreshToken = jwt.sign({ userId: payload.userId, tokenVersion } satisfies RefreshPayload, env.JWT_REFRESH_SECRET, {
    algorithm: "HS256",
    expiresIn: env.REFRESH_TOKEN_TTL_SECONDS,
  });
  return { accessToken, refreshToken };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const { userId, adminId, role } = jwt.verify(token, env.JWT_ACCESS_PUBLIC_KEY, { algorithms: ["RS256"] }) as AccessTokenPayload;
  if (typeof userId !== "number" || typeof adminId !== "number" || !ADMIN_ROLES.includes(role)) {
    throw new Error("Malformed access token payload");
  }
  return { userId, adminId, role };
}

export function verifyRefreshToken(token: string): RefreshPayload {
  const { userId, tokenVersion } = jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ["HS256"] }) as RefreshPayload;
  if (typeof userId !== "number" || typeof tokenVersion !== "number") {
    throw new Error("Malformed refresh token payload");
  }
  return { userId, tokenVersion };
}
