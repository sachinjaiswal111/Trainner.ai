import { educationsRepository } from "@trainerr/dal";
import type { Education } from "@trainerr/types";
import { toEducation } from "../utils/education-values";

// The trainer's degrees, highest first (the first one is flagged isHighest). None -> [].
export async function listEducations(userId: number): Promise<Education[]> {
  const records = await educationsRepository.listForTrainer(userId);
  return Promise.all(records.map((r, i) => toEducation(r, i === 0)));
}

// One entry as the list shows it (isHighest = first in the list).
export async function getEducation(userId: number, id: number): Promise<Education> {
  const records = await educationsRepository.listForTrainer(userId);
  const index = records.findIndex((r) => r.id === id);
  return toEducation(records[index]!, index === 0);
}
