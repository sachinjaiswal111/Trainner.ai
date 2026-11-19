import { achievementsRepository, withTransaction } from "@trainerr/dal";
import { logger } from "../../../../../logger";
import { deleteProofQuietly } from "../../utils/proof-file";
import { achievementNotFound } from "../utils/not-found";

// Removes one of the trainer's entries (+ its trainer_achievement_skills links) in ONE
// transaction, then its proof file (if any).
export async function deleteAchievement(userId: number, id: number): Promise<void> {
  logger.info("deleteAchievement: start", { userId, id });

  const deleted = await withTransaction((tx) => achievementsRepository.deleteForTrainer(id, userId, tx));
  if (!deleted) throw achievementNotFound();

  if (deleted.proofKey) await deleteProofQuietly(deleted.proofKey, "deleted achievement");
  logger.info("deleteAchievement: done", { userId, id });
}
