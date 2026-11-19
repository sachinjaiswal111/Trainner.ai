import { achievementsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { Achievement, SaveAchievementDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { buildAchievementValues, toAchievement } from "../utils/achievement-values";
import { achievementNotFound } from "../utils/not-found";

export interface UpdateAchievementInput {
  userId: number;
  id: number;
  fields: SaveAchievementDto;
  // A NEW verified temp proof (replaces the saved one), or null = keep it (unless fields.removeProof).
  proof: { path: string; originalName: string; kind: ProofKind } | null;
}

// Full replace of one entry (is_verified reset). A replaced/removed proof is deleted only after
// the DB no longer points at it.
export async function updateAchievement({ userId, id, fields, proof }: UpdateAchievementInput): Promise<Achievement> {
  logger.info("updateAchievement: start", { userId, id, newProof: !!proof, removeProof: fields.removeProof });

  const existing = await achievementsRepository.findForTrainer(id, userId);
  if (!existing) throw achievementNotFound();

  const newKey = proof ? await uploadProof("achievement-proofs", userId, proof) : null;
  const proofKey = newKey ?? (fields.removeProof ? null : existing.proofKey);
  try {
    await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      // Deleted in the meantime (another tab) -> 404, and the transaction rolls back.
      if (!(await achievementsRepository.updateForTrainer(id, userId, buildAchievementValues(fields, proofKey), tx))) {
        throw achievementNotFound();
      }
    });
  } catch (err) {
    if (newKey) await deleteProofQuietly(newKey, "orphan after a failed update");
    throw err;
  }

  if (existing.proofKey && existing.proofKey !== proofKey) await deleteProofQuietly(existing.proofKey, "replaced/removed proof");
  logger.info("updateAchievement: done", { userId, id });
  return toAchievement((await achievementsRepository.findForTrainer(id, userId))!);
}
