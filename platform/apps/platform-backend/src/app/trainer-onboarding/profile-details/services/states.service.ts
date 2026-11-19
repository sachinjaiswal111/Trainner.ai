import { locationsRepository } from "@trainerr/dal";
import type { StateOption } from "@trainerr/types";
import { sortByName } from "../utils/sort-by-name";

// India's states + union territories (seeded by db:seed), by name.
export async function listStates(): Promise<StateOption[]> {
  return sortByName(await locationsRepository.listStates());
}
