import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "@trainerr/http";
import { setLogContext } from "@trainerr/logger";
import { API_ERROR_CODE } from "@trainerr/types";
import { clearUserSessionCookie, readUserSessionCookie, verifyUserSessionToken } from "../app/user-auth/utils/user-session";

// Trainer/buyer counterpart of authenticate() (admin, Bearer header): reads the
// httpOnly trainerr_session cookie. Signature/expiry/claims only - no DB call.
export function authenticateUser(req: Request, res: Response, next: NextFunction): void {
  const token = readUserSessionCookie(req);
  if (!token) {
    next(new UnauthorizedError("Not signed in", API_ERROR_CODE.AUTH_REQUIRED));
    return;
  }
  try {
    req.userSession = verifyUserSessionToken(token);
  } catch {
    // Drop the dead cookie so the browser stops sending it.
    clearUserSessionCookie(res);
    next(new UnauthorizedError("Session is invalid or expired - please log in again", API_ERROR_CODE.AUTH_TOKEN_INVALID));
    return;
  }
  setLogContext({ userId: req.userSession.userId });
  next();
}
