import { educationsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, EDUCATION_MAX_ENTRIES, type Education, type SaveEducationDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { assertEducationRefs, buildEducationValues } from "../utils/education-values";
import { getEducation } from "./education.list.service";

export interface CreateEducationInput {
  userId: number;
  fields: SaveEducationDto;
  // The verified temp certificate file (required). The CONTROLLER deletes it afterwards.
  proof: { path: string; originalName: string; kind: ProofKind };
}

const tooMany = () => new BadRequestError(`You can add up to ${EDUCATION_MAX_ENTRIES} degrees`, API_ERROR_CODE.VALIDATION_FAILED);

// Same order as work experience: limit + refs (read-only) -> certificate to S3 -> ONE DB
// transaction (trainers row ensured + LOCKED, limit re-checked, lookups found or added, entry
// appended to the END of the list). If the DB step fails, the new object is removed.
export async function createEducation({ userId, fields, proof }: CreateEducationInput): Promise<Education> {
  logger.info("createEducation: start", { userId });

  if ((await educationsRepository.countForTrainer(userId)) >= EDUCATION_MAX_ENTRIES) throw tooMany();
  await assertEducationRefs(fields);

  const key = await uploadProof("education-proofs", userId, proof);
  let id: number;
  try {
    id = await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      if ((await educationsRepository.countForTrainer(userId, tx)) >= EDUCATION_MAX_ENTRIES) throw tooMany();
      const values = await buildEducationValues(fields, userId, key, tx);
      return educationsRepository.insertForTrainer(userId, values, tx);
    });
  } catch (err) {
    await deleteProofQuietly(key, "orphan after a failed create");
    throw err;
  }

  logger.info("createEducation: done", { userId, id });
  return getEducation(userId, id);
}
