import express, { type Express } from "express";
import { ApiSuccessResponse, asyncHandler, createErrorHandler } from "@trainerr/http";
import { env } from "../config/env.config";
import { logger } from "../logger";

// Local-only HTTP shell: just /health. Production (Lambda) has no HTTP surface.
export function createApp(): Express {
  const app = express();
  app.get("/health", asyncHandler(async (_req, res) => {
    new ApiSuccessResponse("OK", { uptime: process.uptime() }).send(res);
  }));
  app.use(createErrorHandler({ logger, exposeInternalErrors: env.APP_ENV !== "production" }));
  return app;
}
