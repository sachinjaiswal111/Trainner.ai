import { runInTraceContext, withSpan } from "@trainerr/tracing";
import { trainerEventMessageSchema } from "@trainerr/types";
import { logger } from "../logger";
import { handleTrainerEvent } from "../services/trainer-index.service";

// THE shared core for both runtimes (local long-poll + Lambda).
// Throw → the message is retried (visibility timeout) and eventually DLQ'd.
// A message that is invalid and will NEVER succeed is logged and RETURNED
// (acked), not thrown - otherwise it poisons the queue until DLQ.
export async function processMessage(raw: unknown, messageId: string): Promise<void> {
  const parsed = trainerEventMessageSchema.safeParse(raw);
  if (!parsed.success) {
    logger.warn("processMessage: invalid payload, dropping", { messageId, issues: parsed.error.issues });
    return;
  }
  const message = parsed.data;
  await runInTraceContext(message.traceContext, () =>
    withSpan("worker.processMessage", () => handleTrainerEvent(message), {
      "messaging.message.id": messageId,
      "trainerr.event.type": message.type,
    }),
  );
}
