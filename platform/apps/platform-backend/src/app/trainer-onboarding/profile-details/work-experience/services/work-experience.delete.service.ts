import { withTransaction, workExperiencesRepository } from "@trainerr/dal";
import { logger } from "../../../../../logger";
import { workExperienceNotFound } from "../utils/not-found";
import { deleteProofQuietly } from "../../utils/proof-file";

// Removes one of the trainer's entries (+ its trainer_work_skills links) in ONE transaction,
// then its proof file. Pending company/designation/city rows stay for admin cleanup.
export async function deleteWorkExperience(userId: number, id: number): Promise<void> {
  logger.info("deleteWorkExperience: start", { userId, id });

  const existing = await workExperiencesRepository.findForTrainer(id, userId);
  if (!existing) throw workExperienceNotFound();

  const deleted = await withTransaction((tx) => workExperiencesRepository.deleteForTrainer(id, userId, tx));
  if (!deleted) throw workExperienceNotFound();

  await deleteProofQuietly(existing.proofKey, "deleted work experience");
  logger.info("deleteWorkExperience: done", { userId, id });
}
