import type { NextFunction, Request, Response } from "express";
import { NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`No route for ${req.method} ${req.path}`, API_ERROR_CODE.ROUTE_NOT_FOUND));
}
