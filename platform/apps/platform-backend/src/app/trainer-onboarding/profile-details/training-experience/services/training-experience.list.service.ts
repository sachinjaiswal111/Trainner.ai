import { trainingExperiencesRepository } from "@trainerr/dal";
import type { TrainingExperience } from "@trainerr/types";
import { toTrainingExperience } from "../utils/training-experience-values";

// The trainer's entries: ongoing first, then the most recent start. None -> [].
export async function listTrainingExperiences(userId: number): Promise<TrainingExperience[]> {
  const records = await trainingExperiencesRepository.listForTrainer(userId);
  return Promise.all(records.map(toTrainingExperience));
}
