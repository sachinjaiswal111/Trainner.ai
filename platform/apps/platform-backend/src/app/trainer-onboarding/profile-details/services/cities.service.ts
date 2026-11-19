import { locationsRepository } from "@trainerr/dal";
import { NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE, type CityOption } from "@trainerr/types";
import { sortByName } from "../utils/sort-by-name";

// The FULL city list of one state (the FE filters while typing): admin-approved
// cities + the ones this trainer added (still unverified - not flagged, user decision).
export async function listCities(stateId: number, userId: number): Promise<CityOption[]> {
  if (!(await locationsRepository.findStateById(stateId))) {
    throw new NotFoundError("State not found", API_ERROR_CODE.NOT_FOUND);
  }
  return sortByName(await locationsRepository.listCitiesForState(stateId, userId));
}
