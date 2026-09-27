import type { NextFunction, Request, Response } from "express";
import { safeEqual } from "@trainerr/crypto";
import { SERVICE_COMMUNICATION_SECRET_HEADER, UnauthorizedError } from "@trainerr/http";
import { env } from "../config/env.config";

// Gates app/internal/* (service-to-service routes, mounted at /api/v1/internal).
export function verifyServiceCommunicationSecret(req: Request, _res: Response, next: NextFunction): void {
  const provided = req.header(SERVICE_COMMUNICATION_SECRET_HEADER);
  if (!provided || !safeEqual(provided, env.SERVICE_COMMUNICATION_SECRET)) {
    return next(new UnauthorizedError("Invalid service credentials"));
  }
  next();
}
