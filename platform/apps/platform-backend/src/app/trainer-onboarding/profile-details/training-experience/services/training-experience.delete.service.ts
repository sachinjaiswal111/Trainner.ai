import { trainingExperiencesRepository, withTransaction } from "@trainerr/dal";
import { logger } from "../../../../../logger";
import { deleteProofQuietly } from "../../utils/proof-file";
import { trainingExperienceNotFound } from "../utils/not-found";

// Removes one of the trainer's entries (+ its proof url rows) in ONE transaction, then the
// proof files. Pending institution/company rows stay for admin cleanup.
export async function deleteTrainingExperience(userId: number, id: number): Promise<void> {
  logger.info("deleteTrainingExperience: start", { userId, id });

  const proofKeys = await withTransaction((tx) => trainingExperiencesRepository.deleteForTrainer(id, userId, tx));
  if (!proofKeys) throw trainingExperienceNotFound();

  for (const key of proofKeys) await deleteProofQuietly(key, "deleted training experience");
  logger.info("deleteTrainingExperience: done", { userId, id });
}
