import { lookupsRepository } from "@trainerr/dal";
import type { DegreeTypeOption } from "@trainerr/types";

// Approved enum_degree_types (seeded by db:seed: Class 12, Diploma, B.Tech ... PhD, Other) in seed order.
export async function listDegreeTypes(): Promise<DegreeTypeOption[]> {
  return lookupsRepository.listDegreeTypes();
}
