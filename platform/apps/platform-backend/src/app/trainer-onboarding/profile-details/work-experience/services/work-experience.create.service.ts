import { trainersRepository, withTransaction, workExperiencesRepository } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, WORK_EXPERIENCE_MAX_ENTRIES, type SaveWorkExperienceDto, type WorkExperience } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { resolveSkillIds } from "../../utils/skills";
import { assertWorkExperienceRefs, buildWorkExperienceValues, toWorkExperience } from "../utils/work-experience-values";

export interface CreateWorkExperienceInput {
  userId: number;
  fields: SaveWorkExperienceDto;
  // The verified temp proof file (required). The CONTROLLER deletes it afterwards.
  proof: { path: string; originalName: string; kind: ProofKind };
}

const tooMany = () =>
  new BadRequestError(`You can add up to ${WORK_EXPERIENCE_MAX_ENTRIES} work experiences`, API_ERROR_CODE.VALIDATION_FAILED);

// Order: limit + refs (read-only) -> proof to S3 -> ONE DB transaction (trainers row
// ensured + LOCKED, limit re-checked under the lock, title/company/city found or added,
// entry inserted). S3 goes first so the DB never points at a missing file; if the DB step
// fails, the new object is removed again.
export async function createWorkExperience({ userId, fields, proof }: CreateWorkExperienceInput): Promise<WorkExperience> {
  logger.info("createWorkExperience: start", { userId });

  // Cheap early answers - nothing uploaded for a request that can't succeed.
  if ((await workExperiencesRepository.countForTrainer(userId)) >= WORK_EXPERIENCE_MAX_ENTRIES) throw tooMany();
  await assertWorkExperienceRefs(fields, userId);

  const key = await uploadProof("work-proofs", userId, proof);
  let id: number;
  try {
    id = await withTransaction(async (tx) => {
      // The lock serializes this trainer's writes, so two parallel adds can't pass the limit.
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      if ((await workExperiencesRepository.countForTrainer(userId, tx)) >= WORK_EXPERIENCE_MAX_ENTRIES) throw tooMany();
      const values = await buildWorkExperienceValues(fields, userId, key, tx);
      const newId = await workExperiencesRepository.insertForTrainer(userId, values, tx);
      await workExperiencesRepository.replaceSkills(newId, await resolveSkillIds(fields.skills, userId, tx), tx);
      return newId;
    });
  } catch (err) {
    await deleteProofQuietly(key, "orphan after a failed create");
    throw err;
  }

  logger.info("createWorkExperience: done", { userId, id });
  return toWorkExperience((await workExperiencesRepository.findForTrainer(id, userId))!);
}
