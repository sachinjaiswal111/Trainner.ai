import { trainersRepository, trainingExperiencesRepository, withTransaction } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import {
  API_ERROR_CODE,
  TRAINING_EXPERIENCE_MAX_ENTRIES,
  type SaveTrainingExperienceDto,
  type TrainingExperience,
} from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { resolveSkillIds } from "../../utils/skills";
import { assertTrainingExperienceRefs, buildTrainingExperienceValues, toTrainingExperience } from "../utils/training-experience-values";

export interface CreateTrainingExperienceInput {
  userId: number;
  fields: SaveTrainingExperienceDto;
  // The verified temp proof file (required). The CONTROLLER deletes it afterwards.
  proof: { path: string; originalName: string; kind: ProofKind };
}

const tooMany = () =>
  new BadRequestError(`You can add up to ${TRAINING_EXPERIENCE_MAX_ENTRIES} training experiences`, API_ERROR_CODE.VALIDATION_FAILED);

// Same order as work experience: limit + refs (read-only) -> proof to S3 -> ONE DB transaction
// (trainers row ensured + LOCKED, limit re-checked under the lock, institution/company found
// or added, entry + its proof url row inserted). If the DB step fails, the new object is removed.
export async function createTrainingExperience({ userId, fields, proof }: CreateTrainingExperienceInput): Promise<TrainingExperience> {
  logger.info("createTrainingExperience: start", { userId });

  if ((await trainingExperiencesRepository.countForTrainer(userId)) >= TRAINING_EXPERIENCE_MAX_ENTRIES) throw tooMany();
  await assertTrainingExperienceRefs(fields);

  const key = await uploadProof("training-proofs", userId, proof);
  let id: number;
  try {
    id = await withTransaction(async (tx) => {
      // The lock serializes this trainer's writes, so two parallel adds can't pass the limit.
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      if ((await trainingExperiencesRepository.countForTrainer(userId, tx)) >= TRAINING_EXPERIENCE_MAX_ENTRIES) throw tooMany();
      const values = await buildTrainingExperienceValues(fields, userId, tx);
      const newId = await trainingExperiencesRepository.insertForTrainer(userId, values, key, tx);
      await trainingExperiencesRepository.replaceSkills(newId, await resolveSkillIds(fields.skills, userId, tx), tx);
      return newId;
    });
  } catch (err) {
    await deleteProofQuietly(key, "orphan after a failed create");
    throw err;
  }

  logger.info("createTrainingExperience: done", { userId, id });
  return toTrainingExperience((await trainingExperiencesRepository.findForTrainer(id, userId))!);
}
