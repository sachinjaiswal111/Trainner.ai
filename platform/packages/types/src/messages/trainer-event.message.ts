import { z } from "zod";

// Shared by platform-backend (producer) and search-service-worker (consumer)
// so the queue payload can never drift between them. The worker validates
// with this at receipt.
export const TRAINER_EVENT_TYPE = {
  UPSERTED: "trainer.upserted",
  DELETED: "trainer.deleted",
} as const;

export const trainerEventMessageSchema = z.object({
  type: z.enum([TRAINER_EVENT_TYPE.UPSERTED, TRAINER_EVENT_TYPE.DELETED]),
  trainerId: z.number().int(),
  occurredAt: z.string().datetime(),
  // W3C trace context, injected by the producer (see @trainerr/tracing).
  traceContext: z.record(z.string()).optional(),
});
export type TrainerEventMessage = z.infer<typeof trainerEventMessageSchema>;
