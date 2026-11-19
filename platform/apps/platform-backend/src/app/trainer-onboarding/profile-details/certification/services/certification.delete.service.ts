import { certificationsRepository, withTransaction } from "@trainerr/dal";
import { logger } from "../../../../../logger";
import { deleteProofQuietly } from "../../utils/proof-file";
import { certificationNotFound } from "../utils/not-found";

// Removes one of the trainer's entries (+ its trainer_certification_skills links) in ONE
// transaction, then its file. Pending certification/issuer names stay for admin cleanup.
export async function deleteCertification(userId: number, id: number): Promise<void> {
  logger.info("deleteCertification: start", { userId, id });

  const deleted = await withTransaction((tx) => certificationsRepository.deleteForTrainer(id, userId, tx));
  if (!deleted) throw certificationNotFound();

  if (deleted.fileKey) await deleteProofQuietly(deleted.fileKey, "deleted certification");
  logger.info("deleteCertification: done", { userId, id });
}
