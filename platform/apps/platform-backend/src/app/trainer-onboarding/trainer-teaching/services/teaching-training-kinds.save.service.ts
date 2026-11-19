import { trainerTrainingKindsRepository, trainersRepository, withTransaction, type LookupRecord } from "@trainerr/dal";
import type { SaveTeachingTrainingKindsDto } from "@trainerr/types";
import { logger } from "../../../../logger";
import { resolveLookupChoices } from "../utils/teaching-lookups";

// PUT "Kind of trainings you run" = the whole list (replace). Picks or typed names (pending).
export async function saveTeachingTrainingKinds(userId: number, dto: SaveTeachingTrainingKindsDto): Promise<LookupRecord[]> {
  const kinds = await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    const ids = await resolveLookupChoices("training-kinds", dto.trainingKinds, userId, tx);
    await trainerTrainingKindsRepository.replaceForTrainer(userId, ids, tx);
    return trainerTrainingKindsRepository.listForTrainer(userId, tx);
  });
  logger.info("saveTeachingTrainingKinds: done", { userId, count: kinds.length });
  return kinds;
}
