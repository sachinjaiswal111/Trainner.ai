import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE, type RegisterRole } from "@trainerr/types";

// Trainer/buyer role gate (user counterpart of requireRole). Mount after authenticateUser.
export function requireUserRole(...roles: RegisterRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.userSession) return next(new UnauthorizedError("Not signed in", API_ERROR_CODE.AUTH_REQUIRED));
    if (!roles.includes(req.userSession.role)) {
      return next(new ForbiddenError("You do not have permission to perform this action", API_ERROR_CODE.FORBIDDEN));
    }
    next();
  };
}
