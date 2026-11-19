import { lookupsRepository } from "@trainerr/dal";
import type { EmploymentTypeOption } from "@trainerr/types";

// strict_enum_employment_types (seeded by db:seed) in seed order (Full-time first).
export async function listEmploymentTypes(): Promise<EmploymentTypeOption[]> {
  return lookupsRepository.listEmploymentTypes();
}
