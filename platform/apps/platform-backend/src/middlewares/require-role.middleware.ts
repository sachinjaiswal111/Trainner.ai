import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "@trainerr/http";
import type { AdminRole } from "@trainerr/permissions";
import { API_ERROR_CODE } from "@trainerr/types";

// Role gate. Mount after authenticate. Each admin has exactly one role.
export function requireRole(...roles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new UnauthorizedError("Authentication required", API_ERROR_CODE.AUTH_REQUIRED));
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError("You do not have permission to perform this action", API_ERROR_CODE.FORBIDDEN));
    }
    next();
  };
}
