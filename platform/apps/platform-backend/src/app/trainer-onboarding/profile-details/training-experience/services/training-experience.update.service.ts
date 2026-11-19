import { trainersRepository, trainingExperiencesRepository, withTransaction } from "@trainerr/dal";
import type { SaveTrainingExperienceDto, TrainingExperience } from "@trainerr/types";
import { logger } from "../../../../../logger";
import type { ProofKind } from "../../../../../middlewares/verify-proof-signature.middleware";
import { deleteProofQuietly, uploadProof } from "../../utils/proof-file";
import { resolveSkillIds } from "../../utils/skills";
import { trainingExperienceNotFound } from "../utils/not-found";
import { assertTrainingExperienceRefs, buildTrainingExperienceValues, toTrainingExperience } from "../utils/training-experience-values";

export interface UpdateTrainingExperienceInput {
  userId: number;
  id: number;
  fields: SaveTrainingExperienceDto;
  // A NEW verified temp proof file, or null = keep the stored one. The CONTROLLER deletes it.
  proof: { path: string; originalName: string; kind: ProofKind } | null;
}

// Full replace of one entry (is_verified reset). A new proof goes to a NEW key; the old file
// is deleted only after the DB points at the new one.
export async function updateTrainingExperience({ userId, id, fields, proof }: UpdateTrainingExperienceInput): Promise<TrainingExperience> {
  logger.info("updateTrainingExperience: start", { userId, id, newProof: !!proof });

  const existing = await trainingExperiencesRepository.findForTrainer(id, userId);
  if (!existing) throw trainingExperienceNotFound();
  await assertTrainingExperienceRefs(fields);

  const newKey = proof ? await uploadProof("training-proofs", userId, proof) : null;
  try {
    await withTransaction(async (tx) => {
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      const values = await buildTrainingExperienceValues(fields, userId, tx);
      // Deleted in the meantime (another tab) -> 404, and the transaction rolls back.
      if (!(await trainingExperiencesRepository.updateForTrainer(id, userId, values, newKey, tx))) throw trainingExperienceNotFound();
      await trainingExperiencesRepository.replaceSkills(id, await resolveSkillIds(fields.skills, userId, tx), tx);
    });
  } catch (err) {
    if (newKey) await deleteProofQuietly(newKey, "orphan after a failed update");
    throw err;
  }

  if (newKey && existing.proofKey) await deleteProofQuietly(existing.proofKey, "replaced proof");
  logger.info("updateTrainingExperience: done", { userId, id });
  return toTrainingExperience((await trainingExperiencesRepository.findForTrainer(id, userId))!);
}
