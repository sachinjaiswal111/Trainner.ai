import { trainersRepository, withTransaction } from "@trainerr/dal";
import type { SaveSignatureSpecializationDto } from "@trainerr/types";
import { logger } from "../../../../logger";

// PUT "Your signature specialization" (one sentence, optional). null clears it.
export async function saveSignatureSpecialization(userId: number, dto: SaveSignatureSpecializationDto): Promise<string | null> {
  await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    await trainersRepository.setSignatureSpecialization(userId, dto.signatureSpecialization, tx);
  });
  logger.info("saveSignatureSpecialization: done", { userId, cleared: dto.signatureSpecialization === null });
  return dto.signatureSpecialization;
}
