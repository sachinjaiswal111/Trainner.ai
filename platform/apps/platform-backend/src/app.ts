import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { ApiSuccessResponse, asyncHandler, createErrorHandler, logContextMiddleware } from "@trainerr/http";
import { env } from "./config/env.config";
import { logger } from "./logger";
import { notFoundMiddleware } from "./middlewares/not-found.middleware";
import { authRouter } from "./app/AdminAuth/auth.routes";
import { trainerVerificationRouter } from "./app/trainer-verification/trainer-verification.routes";
import { userAuthRouter } from "./app/user-auth/user-auth.routes";
import { trainerOnboardingRouter } from "./app/trainer-onboarding/trainer-onboarding.routes";

export function createApp(): Express {
  const app = express();

  // credentials: true - the refresh token travels as an httpOnly cookie.
  app.use(cors({ origin: env.CORS_ORIGINS.split(",").map((o) => o.trim()), credentials: true }));
  app.use(helmet());
  app.use(express.json());
  app.use(cookieParser());
  app.use(morgan("dev"));
  app.use(logContextMiddleware());

  // /health on EVERY HTTP-serving app.
  app.get("/health", asyncHandler(async (_req, res) => {
    new ApiSuccessResponse("OK", { uptime: process.uptime() }).send(res);
  }));

  app.use("/api/v1/auth", authRouter); // unauthenticated (except /me)
  app.use("/api/v1/trainer-verification", trainerVerificationRouter); // unauthenticated, trainer-only
  app.use("/api/v1/user/auth", userAuthRouter); // unauthenticated, trainer/buyer
  app.use("/api/v1/trainer-onboarding", trainerOnboardingRouter); // trainer session cookie
  // register more module routers here

  app.use(notFoundMiddleware);
  app.use(createErrorHandler({ logger, exposeInternalErrors: env.APP_ENV !== "production" }));
  return app;
}
