import type { RequestHandler } from "express";
import { runWithLogContext } from "@trainerr/logger";

// Mount once, early in app.ts (after the standard middleware, before routers).
export function logContextMiddleware(): RequestHandler {
  return (_req, _res, next) => {
    runWithLogContext(() => next());
  };
}
