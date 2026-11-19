import { trainerAudiencesRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { AudienceType } from "@trainerr/enums";
import type { SaveTeachingAudiencesDto } from "@trainerr/types";
import { logger } from "../../../../logger";

// PUT "Whom you train" = the audience types picked (replace). One row per trainer and type.
export async function saveTeachingAudiences(userId: number, dto: SaveTeachingAudiencesDto): Promise<AudienceType[]> {
  const types = await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    await trainerAudiencesRepository.replaceForTrainer(userId, dto.audienceTypes, tx);
    return trainerAudiencesRepository.listForTrainer(userId, tx);
  });
  logger.info("saveTeachingAudiences: done", { userId, count: types.length });
  return types;
}
