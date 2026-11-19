import { keepPreviousData, useQuery, type QueryClient } from "@tanstack/react-query";
import type { LookupKind } from "@trainerr/types";
// REAL backend (GET /trainer-onboarding/profile-details/<kind>?q=).
import { searchLookup } from "./lookup-search.api";

const lookupSearchRoot = ["trainer-onboarding", "lookup-search"] as const;

// One cache entry per (list, text). Only while the picker is open; the previous answer stays
// on screen while the next one loads.
export function useLookupSearch(kind: LookupKind, q: string, enabled: boolean) {
  return useQuery({
    queryKey: [...lookupSearchRoot, kind, q],
    queryFn: () => searchLookup(kind, q).then((res) => res.data.data),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

// After a save that may have added a pending name - the trainer's own names show up next time.
export const invalidateLookupSearches = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: lookupSearchRoot });
