import type { CityOption, CountryOption, StateOption } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Location lookups of the Profile details step (trainer session).
const BASE = "/trainer-onboarding/profile-details";

export function getCountries() {
  return apiClient.get<ApiSuccessBody<CountryOption[]>>(`${BASE}/countries`);
}

export function getCountryStates(countryId: number) {
  return apiClient.get<ApiSuccessBody<StateOption[]>>(`${BASE}/countries/${countryId}/states`);
}

export function getStates() {
  return apiClient.get<ApiSuccessBody<StateOption[]>>(`${BASE}/states`);
}

// The state's FULL list (approved + the trainer's own added cities) - filtered on the page.
export function getCities(stateId: number) {
  return apiClient.get<ApiSuccessBody<CityOption[]>>(`${BASE}/states/${stateId}/cities`);
}
