import { educationsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { Education, SaveEducationDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { buildEducationValues, assertEducationRefs } from "../utils/education-values";
import { educationNotFound } from "../utils/not-found";
import { getEducation } from "./education.list.service";

export interface UpdateEducationInput {
  userId: number;
  id: number;
  fields: SaveEducationDto;
  // A NEW verified temp certificate, or null = keep the stored one. The CONTROLLER deletes it.
  proof: { path: string; originalName: string; kind: ProofKind } | null;
}

// Full replace of one entry (position in the list kept, is_verified reset). A new certificate
// goes to a NEW key; the old file is deleted only after the DB points at the new one.
export async function updateEducation({ userId, id, fields, proof }: UpdateEducationInput): Promise<Education> {
  logger.info("updateEducation: start", { userId, id, newProof: !!proof });

  const existing = await educationsRepository.findForTrainer(id, userId);
  if (!existing) throw educationNotFound();
  await assertEducationRefs(fields);

  const newKey = proof ? await uploadProof("education-proofs", userId, proof) : null;
  try {
    await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      const values = await buildEducationValues(fields, userId, newKey ?? existing.certificateKey, tx);
      // Deleted in the meantime (another tab) -> 404, and the transaction rolls back.
      if (!(await educationsRepository.updateForTrainer(id, userId, values, tx))) throw educationNotFound();
    });
  } catch (err) {
    if (newKey) await deleteProofQuietly(newKey, "orphan after a failed update");
    throw err;
  }

  if (newKey) await deleteProofQuietly(existing.certificateKey, "replaced certificate");
  logger.info("updateEducation: done", { userId, id });
  return getEducation(userId, id);
}
