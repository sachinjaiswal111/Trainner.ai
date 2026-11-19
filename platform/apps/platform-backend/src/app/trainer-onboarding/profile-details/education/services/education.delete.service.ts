import { educationsRepository, withTransaction } from "@trainerr/dal";
import { logger } from "../../../../../logger";
import { deleteProofQuietly } from "../../utils/proof-file";
import { educationNotFound } from "../utils/not-found";

// Removes one of the trainer's entries (+ its trainer_educational_skills links) in ONE
// transaction, then its certificate. If it was the highest, the next one becomes the highest
// (the list order). Pending lookup rows stay for admin cleanup.
export async function deleteEducation(userId: number, id: number): Promise<void> {
  logger.info("deleteEducation: start", { userId, id });

  const key = await withTransaction((tx) => educationsRepository.deleteForTrainer(id, userId, tx));
  if (key === null) throw educationNotFound();

  await deleteProofQuietly(key, "deleted education");
  logger.info("deleteEducation: done", { userId, id });
}
