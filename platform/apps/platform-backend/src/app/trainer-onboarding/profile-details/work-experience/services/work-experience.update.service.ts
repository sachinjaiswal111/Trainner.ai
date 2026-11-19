import { trainersRepository, withTransaction, workExperiencesRepository } from "@trainerr/dal";
import type { SaveWorkExperienceDto, WorkExperience } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { workExperienceNotFound } from "../utils/not-found";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { resolveSkillIds } from "../../utils/skills";
import { assertWorkExperienceRefs, buildWorkExperienceValues, toWorkExperience } from "../utils/work-experience-values";

export interface UpdateWorkExperienceInput {
  userId: number;
  id: number;
  fields: SaveWorkExperienceDto;
  // A NEW verified temp proof file, or null = keep the stored one. The CONTROLLER deletes it.
  proof: { path: string; originalName: string; kind: ProofKind } | null;
}

// Full replace of one entry (is_verified reset - user decision). A new proof goes to a NEW
// key; the old file is deleted only after the DB points at the new one.
export async function updateWorkExperience({ userId, id, fields, proof }: UpdateWorkExperienceInput): Promise<WorkExperience> {
  logger.info("updateWorkExperience: start", { userId, id, newProof: !!proof });

  const existing = await workExperiencesRepository.findForTrainer(id, userId);
  if (!existing) throw workExperienceNotFound();
  await assertWorkExperienceRefs(fields, userId);

  const newKey = proof ? await uploadProof("work-proofs", userId, proof) : null;
  try {
    await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      const values = await buildWorkExperienceValues(fields, userId, newKey ?? existing.proofKey, tx);
      // Deleted in the meantime (another tab) -> 404, and the transaction rolls back.
      if (!(await workExperiencesRepository.updateForTrainer(id, userId, values, tx))) throw workExperienceNotFound();
      await workExperiencesRepository.replaceSkills(id, await resolveSkillIds(fields.skills, userId, tx), tx);
    });
  } catch (err) {
    if (newKey) await deleteProofQuietly(newKey, "orphan after a failed update");
    throw err;
  }

  if (newKey) await deleteProofQuietly(existing.proofKey, "replaced proof");
  logger.info("updateWorkExperience: done", { userId, id });
  return toWorkExperience((await workExperiencesRepository.findForTrainer(id, userId))!);
}
