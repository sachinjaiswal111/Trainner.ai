import { closeDal, initDal } from "@trainerr/dal";
import { shutdownTracing } from "@trainerr/tracing";
import { createSqsClient, deleteMessage, receiveMessages } from "@trainerr/sqs";
import { processMessage } from "../consumer/process-message";
import { createApp } from "./app";
import { env } from "../config/env.config";
import { logger } from "../logger";

const GRACEFUL_SHUTDOWN_TIMEOUT_MS = 10_000;
const RECEIVE_MAX_MESSAGES = 10; // SQS max per ReceiveMessage
const RECEIVE_WAIT_TIME_SECONDS = 20; // long poll - no busy loop on an idle queue
const RECEIVE_ERROR_BACKOFF_MS = 5_000; // e.g. LocalStack not up yet

async function bootstrap(): Promise<void> {
  initDal(env.DATABASE_URL); // same single-connection default as the Lambda

  const app = createApp(); // just /health
  const server = app.listen(env.PORT, () =>
    logger.info(`search-service-worker listening on port ${env.PORT} (${env.APP_ENV})`),
  );

  if (!env.AWS_ACCESS_KEY_ID || !env.AWS_SECRET_ACCESS_KEY) {
    throw new Error("AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are required for the local consumer loop");
  }
  const sqsClient = createSqsClient({
    region: env.AWS_REGION,
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    endpointOverride: env.AWS_ENDPOINT_URL_OVERRIDE,
  });

  let isConsuming = true;
  const consumerLoop = (async () => {
    while (isConsuming) {
      const messages = await receiveMessages(sqsClient, env.SQS_QUEUE_URL, {
        maxNumberOfMessages: RECEIVE_MAX_MESSAGES,
        waitTimeSeconds: RECEIVE_WAIT_TIME_SECONDS,
      }).catch(async (error: unknown) => {
        logger.error("consumer loop: receiveMessages failed", { error: error instanceof Error ? error.message : error });
        await new Promise((resolve) => setTimeout(resolve, RECEIVE_ERROR_BACKOFF_MS));
        return [];
      });

      for (const message of messages) {
        try {
          await processMessage(JSON.parse(message.body) as unknown, message.messageId);
          await deleteMessage(sqsClient, env.SQS_QUEUE_URL, message.receiptHandle);
        } catch (error) {
          // Leave in flight - the visibility timeout redelivers it (then DLQ).
          logger.error("consumer loop: message failed", { messageId: message.messageId, error });
        }
      }
    }
  })();

  let isShuttingDown = false;
  function shutdown(signal: string): void {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info(`${signal} received, shutting down gracefully`);
    isConsuming = false;
    const forceExitTimer = setTimeout(() => process.exit(1), GRACEFUL_SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async (err) => {
      await consumerLoop.catch(() => undefined);
      await Promise.allSettled([closeDal(), shutdownTracing()]);
      clearTimeout(forceExitTimer);
      process.exit(err ? 1 : 0);
    });
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

bootstrap().catch((err) => {
  logger.error("Failed to start search-service-worker", { error: err });
  process.exit(1);
});
