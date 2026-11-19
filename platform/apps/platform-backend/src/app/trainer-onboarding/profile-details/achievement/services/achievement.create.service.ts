import { achievementsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { ACHIEVEMENT_MAX_ENTRIES, API_ERROR_CODE, type Achievement, type SaveAchievementDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { buildAchievementValues, toAchievement } from "../utils/achievement-values";

export interface CreateAchievementInput {
  userId: number;
  fields: SaveAchievementDto;
  // The verified temp proof file, or null (proof is optional). The CONTROLLER deletes it.
  proof: { path: string; originalName: string; kind: ProofKind } | null;
}

const tooMany = () =>
  new BadRequestError(`You can add up to ${ACHIEVEMENT_MAX_ENTRIES} achievements`, API_ERROR_CODE.VALIDATION_FAILED);

// Limit (read-only) -> proof to S3 (if any) -> ONE DB transaction (trainers row ensured + LOCKED,
// limit re-checked, entry inserted). If the DB step fails, the new object is removed.
export async function createAchievement({ userId, fields, proof }: CreateAchievementInput): Promise<Achievement> {
  logger.info("createAchievement: start", { userId, withProof: !!proof });

  if ((await achievementsRepository.countForTrainer(userId)) >= ACHIEVEMENT_MAX_ENTRIES) throw tooMany();

  const key = proof ? await uploadProof("achievement-proofs", userId, proof) : null;
  let id: number;
  try {
    id = await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      if ((await achievementsRepository.countForTrainer(userId, tx)) >= ACHIEVEMENT_MAX_ENTRIES) throw tooMany();
      return achievementsRepository.insertForTrainer(userId, buildAchievementValues(fields, key), tx);
    });
  } catch (err) {
    if (key) await deleteProofQuietly(key, "orphan after a failed create");
    throw err;
  }

  logger.info("createAchievement: done", { userId, id });
  return toAchievement((await achievementsRepository.findForTrainer(id, userId))!);
}
