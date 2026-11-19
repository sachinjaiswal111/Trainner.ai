import type { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// Onboarding gate: the trainer must have REACHED `step` (users.onboarding_step, carried
// in the session token). Mount after authenticateUser; before any uploader, so nothing
// is written to disk for a trainer who isn't there yet.
export function requireOnboardingStep(step: number) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.userSession) return next(new UnauthorizedError("Not signed in", API_ERROR_CODE.AUTH_REQUIRED));
    if (req.userSession.onboardingStep < step) {
      return next(new ForbiddenError("Complete the earlier onboarding steps first", API_ERROR_CODE.FORBIDDEN));
    }
    next();
  };
}
