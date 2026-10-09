import type { CookieOptions, Request, Response } from "express";
import { env } from "../../../config/env.config";

export const REFRESH_COOKIE_NAME = "trainerr_rt";

// Scoped to the auth routes only. In production the frontend and API live on
// different sites, so the cookie must be SameSite=None + Secure; locally both
// are on localhost (same site) and plain http, so Lax without Secure.
function cookieOptions(): CookieOptions {
  const isProduction = env.APP_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/v1/auth",
  };
}

export function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, { ...cookieOptions(), maxAge: env.REFRESH_TOKEN_TTL_SECONDS * 1000 });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions());
}

export function readRefreshCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === "string" ? value : undefined;
}
