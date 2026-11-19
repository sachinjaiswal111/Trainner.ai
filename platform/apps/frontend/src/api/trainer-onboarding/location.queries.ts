import { useQuery } from "@tanstack/react-query";
// REAL backend (GET /trainer-onboarding/profile-details/countries[/:id/states], /states[/:id/cities]).
import { getCities, getCountries, getCountryStates, getStates } from "./location.api";

export const citiesKey = (stateId: number) => ["trainer-onboarding", "locations", "cities", stateId] as const;

// The 36 states/UTs practically never change -> load once per session.
export function useStates() {
  return useQuery({
    queryKey: ["trainer-onboarding", "locations", "states"],
    queryFn: () => getStates().then((res) => res.data.data),
    staleTime: Infinity,
  });
}

// One state's full city list (stateId null = no state picked = no request).
export function useCities(stateId: number | null) {
  return useQuery({
    queryKey: citiesKey(stateId ?? 0),
    queryFn: () => getCities(stateId!).then((res) => res.data.data),
    enabled: stateId !== null,
    staleTime: 5 * 60_000,
  });
}

// Countries (only India today) - load once per session.
export function useCountries() {
  return useQuery({
    queryKey: ["trainer-onboarding", "locations", "countries"],
    queryFn: () => getCountries().then((res) => res.data.data),
    staleTime: Infinity,
  });
}

// One country's states (countryId null = no country picked = no request).
export function useCountryStates(countryId: number | null) {
  return useQuery({
    queryKey: ["trainer-onboarding", "locations", "countries", countryId ?? 0, "states"],
    queryFn: () => getCountryStates(countryId!).then((res) => res.data.data),
    enabled: countryId !== null,
    staleTime: Infinity,
  });
}
