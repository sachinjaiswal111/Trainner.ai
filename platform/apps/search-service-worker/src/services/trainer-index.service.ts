import { TRAINER_EVENT_TYPE, type TrainerEventMessage } from "@trainerr/types";
import { logger } from "../logger";

// STUB. The search engine (OpenSearch / Typesense / Meilisearch / Postgres FTS)
// is not decided yet - see "Still open" in the architecture skill. Once it is,
// this loads the trainer via @trainerr/dal and upserts/removes the document.
export async function handleTrainerEvent(message: TrainerEventMessage): Promise<void> {
  switch (message.type) {
    case TRAINER_EVENT_TYPE.UPSERTED:
      logger.info("indexTrainer (stub): would upsert trainer document", { trainerId: message.trainerId });
      return;
    case TRAINER_EVENT_TYPE.DELETED:
      logger.info("indexTrainer (stub): would delete trainer document", { trainerId: message.trainerId });
      return;
  }
}
