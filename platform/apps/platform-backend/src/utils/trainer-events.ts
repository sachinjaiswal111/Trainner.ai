import { createSqsClient, sendMessage } from "@trainerr/sqs";
import { injectTraceContext } from "@trainerr/tracing";
import { trainerEventMessageSchema, type TrainerEventMessage } from "@trainerr/types";
import { env } from "../config/env.config";
import { logger } from "../logger";

const sqsClient = createSqsClient({
  region: env.AWS_REGION,
  accessKeyId: env.AWS_ACCESS_KEY_ID,
  secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  endpointOverride: env.AWS_ENDPOINT_URL_OVERRIDE,
});

// Producer side of the trainer-events queue (consumed by search-service-worker
// to keep the search index fresh). Call after a trainer write commits.
export async function publishTrainerEvent(event: Omit<TrainerEventMessage, "occurredAt" | "traceContext">): Promise<void> {
  if (!env.SQS_QUEUE_URL) {
    logger.warn("publishTrainerEvent: SQS_QUEUE_URL not set, skipping", { type: event.type, trainerId: event.trainerId });
    return;
  }
  const traceContext: Record<string, string> = {};
  injectTraceContext(traceContext);
  const message = trainerEventMessageSchema.parse({ ...event, occurredAt: new Date().toISOString(), traceContext });
  await sendMessage(sqsClient, env.SQS_QUEUE_URL, message);
  logger.info("publishTrainerEvent: sent", { type: event.type, trainerId: event.trainerId });
}
