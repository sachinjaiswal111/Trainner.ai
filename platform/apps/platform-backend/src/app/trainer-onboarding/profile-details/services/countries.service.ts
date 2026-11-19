import { locationsRepository } from "@trainerr/dal";
import { NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE, type CountryOption, type StateOption } from "@trainerr/types";
import { sortByName } from "../utils/sort-by-name";

// strict_enum_countries (only India seeded), by name.
export async function listCountries(): Promise<CountryOption[]> {
  return sortByName(await locationsRepository.listCountries());
}

// One country's states, by name; 404 for an unknown country.
export async function listCountryStates(countryId: number): Promise<StateOption[]> {
  if (!(await locationsRepository.findCountryById(countryId))) {
    throw new NotFoundError("Country not found", API_ERROR_CODE.NOT_FOUND);
  }
  return sortByName(await locationsRepository.listStatesByCountry(countryId));
}
