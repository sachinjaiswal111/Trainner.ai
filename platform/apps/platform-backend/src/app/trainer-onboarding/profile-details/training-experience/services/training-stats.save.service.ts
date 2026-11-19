import { trainersRepository, trainerStatsRepository, withTransaction } from "@trainerr/dal";
import type { SaveTrainingStatsDto, TrainingStats } from "@trainerr/types";
import { logger } from "../../../../../logger";

// UPSERT of the trainer's totals (stats_verified reset). The trainers row is ensured first
// (trainer_stats.trainer_id -> trainers.user_id).
export async function saveTrainingStats(userId: number, dto: SaveTrainingStatsDto): Promise<TrainingStats> {
  await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    await trainerStatsRepository.upsertForTrainer(userId, dto, tx);
  });
  logger.info("saveTrainingStats: done", { userId });
  return { totalSessionsDelivered: dto.totalSessionsDelivered, totalStudentsTrained: dto.totalStudentsTrained };
}
