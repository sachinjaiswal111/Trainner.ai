import type { NextFunction, Request, Response } from "express";
import type { Logger } from "@trainerr/logger";
import { API_ERROR_CODE } from "@trainerr/types";
import { AppError } from "./errors";
import { ApiErrorResponse } from "./responses";

// Only fields SAFE to log. Postgres `detail` and `where` are deliberately
// excluded - they embed the offending row's column VALUES (i.e. PII).
interface PostgresErrorLike { code?: string; constraint_name?: string; routine?: string; severity?: string }

function pgFields(err: unknown): Record<string, unknown> {
  const pg = err as PostgresErrorLike | null;
  if (!pg || typeof pg !== "object") return {};
  const { code, constraint_name, routine, severity } = pg;
  if (!code && !constraint_name && !routine) return {};
  return { pgCode: code, pgConstraint: constraint_name, pgRoutine: routine, pgSeverity: severity };
}

export interface ErrorHandlerOptions {
  logger: Logger;
  // true in development: return the raw error message on 500s for easy
  // debugging. false in production: DB errors name tables/constraints.
  exposeInternalErrors?: boolean;
}

// A FACTORY because it logs with the app's own logger. Register once per app,
// after all routers.
export function createErrorHandler({ logger, exposeInternalErrors = false }: ErrorHandlerOptions) {
  return function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
    const context = { method: req.method, path: req.path };

    if (err instanceof AppError) {
      // Expected protocol rejections (401/403/404...): warn, no stack.
      logger.warn("request rejected", { ...context, statusCode: err.statusCode, code: err.code, message: err.message });
      new ApiErrorResponse(err.message, err.errors, err.statusCode, err.code).send(res);
      return;
    }

    // Malformed JSON body from express.json() - a client error, not a 500.
    const bodyErr = err as { type?: string; status?: number } | null;
    if (bodyErr?.type === "entity.parse.failed") {
      logger.warn("request rejected", { ...context, statusCode: 400, message: "Malformed JSON body" });
      new ApiErrorResponse("Malformed JSON body", undefined, 400, API_ERROR_CODE.VALIDATION_FAILED).send(res);
      return;
    }

    logger.error("unhandled error", {
      ...context,
      statusCode: 500,
      message: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      ...pgFields(err),
    });

    const message = exposeInternalErrors && err instanceof Error ? err.message : "Internal Server Error";
    new ApiErrorResponse(message, undefined, 500, API_ERROR_CODE.INTERNAL_ERROR).send(res);
  };
}
