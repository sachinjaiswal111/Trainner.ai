import { trainerStatsRepository } from "@trainerr/dal";
import type { TrainingStats } from "@trainerr/types";

// The self-declared totals (trainer_stats); nothing saved yet -> both null.
export async function getTrainingStats(userId: number): Promise<TrainingStats> {
  return (await trainerStatsRepository.findForTrainer(userId)) ?? { totalSessionsDelivered: null, totalStudentsTrained: null };
}
