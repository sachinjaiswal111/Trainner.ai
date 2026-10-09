import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "@trainerr/http";
import { setLogContext } from "@trainerr/logger";
import { API_ERROR_CODE } from "@trainerr/types";
import { verifyAccessToken } from "../app/AdminAuth/services/auth.tokens.service";

// Verifies signature/expiry only - no per-request DB round trip. Not applied
// globally: /health and the public /api/v1/auth/* routes stay open.
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    next(new UnauthorizedError("Missing or malformed Authorization header", API_ERROR_CODE.AUTH_REQUIRED));
    return;
  }
  try {
    req.user = verifyAccessToken(header.slice("Bearer ".length));
  } catch {
    next(new UnauthorizedError("Invalid or expired access token", API_ERROR_CODE.AUTH_TOKEN_INVALID));
    return;
  }
  setLogContext({ userId: req.user.userId, adminId: req.user.adminId });
  next();
}
