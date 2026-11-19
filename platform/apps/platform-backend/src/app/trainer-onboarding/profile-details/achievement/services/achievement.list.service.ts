import { achievementsRepository } from "@trainerr/dal";
import type { Achievement } from "@trainerr/types";
import { toAchievement } from "../utils/achievement-values";

// The trainer's achievements, newest year first (no year last). None -> [].
export async function listAchievements(userId: number): Promise<Achievement[]> {
  const records = await achievementsRepository.listForTrainer(userId);
  return Promise.all(records.map(toAchievement));
}
