import { certificationsRepository } from "@trainerr/dal";
import type { Certification } from "@trainerr/types";
import { toCertification } from "../utils/certification-values";

// The trainer's certifications, newest issue first. None -> [].
export async function listCertifications(userId: number): Promise<Certification[]> {
  const records = await certificationsRepository.listForTrainer(userId);
  return Promise.all(records.map(toCertification));
}
