import { certificationsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, CERTIFICATION_MAX_ENTRIES, type Certification, type SaveCertificationDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { assertFileOrLink, buildCertificationValues, toCertification } from "../utils/certification-values";

export interface CreateCertificationInput {
  userId: number;
  fields: SaveCertificationDto;
  // The verified temp certificate file, or null (then the link is required). The CONTROLLER deletes it.
  file: { path: string; originalName: string; kind: ProofKind } | null;
}

const tooMany = () =>
  new BadRequestError(`You can add up to ${CERTIFICATION_MAX_ENTRIES} certifications`, API_ERROR_CODE.VALIDATION_FAILED);

// Same order as work experience: checks (read-only) -> file to S3 (if any) -> ONE DB transaction
// (trainers row ensured + LOCKED, limit re-checked, names found or added, entry inserted). If
// the DB step fails, the new object is removed.
export async function createCertification({ userId, fields, file }: CreateCertificationInput): Promise<Certification> {
  logger.info("createCertification: start", { userId, withFile: !!file });

  assertFileOrLink(!!file, fields.url);
  if ((await certificationsRepository.countForTrainer(userId)) >= CERTIFICATION_MAX_ENTRIES) throw tooMany();

  const key = file ? await uploadProof("certification-files", userId, file) : null;
  let id: number;
  try {
    id = await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      if ((await certificationsRepository.countForTrainer(userId, tx)) >= CERTIFICATION_MAX_ENTRIES) throw tooMany();
      const values = await buildCertificationValues(fields, userId, key, tx);
      return certificationsRepository.insertForTrainer(userId, values, tx);
    });
  } catch (err) {
    if (key) await deleteProofQuietly(key, "orphan after a failed create");
    throw err;
  }

  logger.info("createCertification: done", { userId, id });
  return toCertification((await certificationsRepository.findForTrainer(id, userId))!);
}
