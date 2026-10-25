import type { CookieOptions, Request, Response } from "express";
import { z } from "zod";
import { REGISTER_ROLES, type UserMe } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { signJwt, verifyJwt } from "../../../utils/jwt";

export const USER_SESSION_COOKIE_NAME = "trainerr_session";

// The ONLY session of a trainer/buyer. Lives solely in the httpOnly cookie,
// never in a response body, so page JS can't read it. The JWT payload IS UserMe
// (GET /user/auth/me answers it without a DB call) - a snapshot at sign-in; if
// email/number changes become possible, re-issue the cookie.
export type UserSessionPayload = UserMe;

// Claims are re-checked after the signature: a validly signed token of another
// shape (e.g. an admin access token, same key pair) must not pass as a session.
const userSessionClaimsSchema = z.object({
  userId: z.number().int().positive(),
  email: z.string().nullable(),
  whatsappNumber: z.string().min(1),
  role: z.enum(REGISTER_ROLES),
  onboardingStep: z.number().int().min(1),
});

// Same SameSite/Secure rules as the admin refresh cookie (see AdminAuth
// utils/refresh-cookie.ts). Path "/" - every user API needs it.
function cookieOptions(): CookieOptions {
  const isProduction = env.APP_ENV === "production";
  return { httpOnly: true, secure: isProduction, sameSite: isProduction ? "none" : "lax", path: "/" };
}

// Accepts any sign-in result (UserSessionInfo is a superset) but signs ONLY the
// session fields, picked explicitly so nothing extra leaks into the token.
// Also called to RE-ISSUE the cookie when onboardingStep changes (it lives in
// the token) - that restarts the session lifetime too.
export function setUserSessionCookie(res: Response, user: UserSessionPayload): void {
  const payload: UserSessionPayload = {
    userId: user.userId,
    email: user.email,
    whatsappNumber: user.whatsappNumber,
    role: user.role,
    onboardingStep: user.onboardingStep,
  };
  res.cookie(USER_SESSION_COOKIE_NAME, signJwt(payload, env.USER_SESSION_TTL_SECONDS), {
    ...cookieOptions(),
    maxAge: env.USER_SESSION_TTL_SECONDS * 1000,
  });
}

// Options must match the ones it was set with, or the browser keeps the cookie.
export function clearUserSessionCookie(res: Response): void {
  res.clearCookie(USER_SESSION_COOKIE_NAME, cookieOptions());
}

export function readUserSessionCookie(req: Request): string | undefined {
  const value: unknown = req.cookies?.[USER_SESSION_COOKIE_NAME];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

// Throws on bad signature, expiry or wrong claim shape.
export function verifyUserSessionToken(token: string): UserSessionPayload {
  return userSessionClaimsSchema.parse(verifyJwt(token));
}
