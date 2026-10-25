import { closeDal, initDal } from "@trainerr/dal";
import { shutdownTracing } from "@trainerr/tracing";
import { createApp } from "./app";
import { env } from "./config/env.config";
import { logger } from "./logger";
import { prepareUploadTempDir } from "./utils/storage/temp-dir";

// Long-running server → real pool. A deployment-topology constant, not an env
// var. (Per-invocation runtimes like the Lambda worker keep the default of 1.)
const DB_POOL_MAX = 10;
// Guarantees exit within a known window even if server.close() never calls back.
const GRACEFUL_SHUTDOWN_TIMEOUT_MS = 10_000;

async function bootstrap(): Promise<void> {
  initDal(env.DATABASE_URL, { max: DB_POOL_MAX });
  await prepareUploadTempDir();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`platform-backend listening on port ${env.PORT} (${env.APP_ENV})`);
  });

  let isShuttingDown = false;
  function shutdown(signal: string): void {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully`);

    const forceExitTimer = setTimeout(() => {
      logger.error("Graceful shutdown timed out, forcing exit");
      process.exit(1);
    }, GRACEFUL_SHUTDOWN_TIMEOUT_MS).unref();

    server.close(async (err) => {
      if (err) logger.error("Error while closing HTTP server", { error: err });
      await Promise.allSettled([closeDal(), shutdownTracing()]);
      clearTimeout(forceExitTimer);
      process.exit(err ? 1 : 0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.error("Failed to start platform-backend", { error: err });
  process.exit(1);
});
