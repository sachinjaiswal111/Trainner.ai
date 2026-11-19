import { compensationRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { Compensation, SaveCompensationDto } from "@trainerr/types";
import { logger } from "../../../../../logger";

// UPSERT of the trainer's fee; everything cleared (no amounts, not negotiable) removes the row.
// The trainers row is ensured first (trainer_expected_compensation.trainer_id -> trainers.user_id).
// Amounts are never logged (private).
export async function saveCompensation(userId: number, dto: SaveCompensationDto): Promise<Compensation> {
  const empty = dto.perHour === null && dto.perDay === null && !dto.isNegotiable;
  await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    if (empty) return compensationRepository.deleteForTrainer(userId, tx);
    await compensationRepository.upsertForTrainer(
      userId,
      {
        perHour: dto.perHour === null ? null : String(dto.perHour),
        perDay: dto.perDay === null ? null : String(dto.perDay),
        isNegotiable: dto.isNegotiable,
      },
      tx,
    );
  });
  logger.info("saveCompensation: done", { userId, cleared: empty });
  return { perHour: dto.perHour, perDay: dto.perDay, isNegotiable: dto.isNegotiable };
}
