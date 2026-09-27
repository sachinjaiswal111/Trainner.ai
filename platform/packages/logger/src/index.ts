import winston from "winston";
import { getLogContext } from "./log-context";

export type Logger = winston.Logger;
export { runWithLogContext, setLogContext, getLogContext, type LogContext } from "./log-context";

// Stamps userId/adminId from the request context onto every log line,
// without clobbering a value a call site passed explicitly.
const withLogContext = winston.format((info) => {
  const context = getLogContext();
  if (context?.userId !== undefined && info.userId === undefined) info.userId = context.userId;
  if (context?.adminId !== undefined && info.adminId === undefined) info.adminId = context.adminId;
  return info;
})();

// trace_id/span_id are injected by @opentelemetry/instrumentation-winston
// automatically - but ONLY if winston is require()'d after initTracing() runs.
// That holds because this package is only ever loaded transitively from an
// app's dedicated instrumentation.ts entrypoint.
export function createLogger({ service }: { service: string }): Logger {
  return winston.createLogger({
    level: process.env.LOG_LEVEL ?? "info",
    defaultMeta: { service },
    format: winston.format.combine(
      withLogContext,
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json(),
    ),
    transports: [new winston.transports.Console()],
  });
}
