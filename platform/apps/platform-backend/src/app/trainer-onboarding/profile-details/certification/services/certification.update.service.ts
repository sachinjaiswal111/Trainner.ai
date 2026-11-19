import { certificationsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { Certification, SaveCertificationDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { assertFileOrLink, buildCertificationValues, toCertification } from "../utils/certification-values";
import { certificationNotFound } from "../utils/not-found";

export interface UpdateCertificationInput {
  userId: number;
  id: number;
  fields: SaveCertificationDto;
  // A NEW verified temp file (replaces the saved one), or null = keep it (unless fields.removeFile).
  file: { path: string; originalName: string; kind: ProofKind } | null;
}

// Full replace of one entry (is_verified reset). The resulting entry must still have a file or
// a link. A replaced/removed file is deleted only after the DB no longer points at it.
export async function updateCertification({ userId, id, fields, file }: UpdateCertificationInput): Promise<Certification> {
  logger.info("updateCertification: start", { userId, id, newFile: !!file, removeFile: fields.removeFile });

  const existing = await certificationsRepository.findForTrainer(id, userId);
  if (!existing) throw certificationNotFound();
  const keepsOldFile = !file && !fields.removeFile && existing.fileKey !== null;
  assertFileOrLink(!!file || keepsOldFile, fields.url);

  const newKey = file ? await uploadProof("certification-files", userId, file) : null;
  const fileKey = newKey ?? (keepsOldFile ? existing.fileKey : null);
  try {
    await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      const values = await buildCertificationValues(fields, userId, fileKey, tx);
      // Deleted in the meantime (another tab) -> 404, and the transaction rolls back.
      if (!(await certificationsRepository.updateForTrainer(id, userId, values, tx))) throw certificationNotFound();
    });
  } catch (err) {
    if (newKey) await deleteProofQuietly(newKey, "orphan after a failed update");
    throw err;
  }

  if (existing.fileKey && existing.fileKey !== fileKey) await deleteProofQuietly(existing.fileKey, "replaced/removed certificate file");
  logger.info("updateCertification: done", { userId, id });
  return toCertification((await certificationsRepository.findForTrainer(id, userId))!);
}
