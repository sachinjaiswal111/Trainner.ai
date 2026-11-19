import { workExperiencesRepository } from "@trainerr/dal";
import type { WorkExperience } from "@trainerr/types";
import { toWorkExperience } from "../utils/work-experience-values";

// The trainer's entries: current roles first, then the most recent start. None -> [].
export async function listWorkExperiences(userId: number): Promise<WorkExperience[]> {
  const records = await workExperiencesRepository.listForTrainer(userId);
  return Promise.all(records.map(toWorkExperience));
}
