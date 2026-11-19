import { lookupsRepository, type SearchableLookup } from "@trainerr/dal";
import { LOOKUP_SEARCH_LIMIT, normalizeLookupName, type LookupOption } from "@trainerr/types";

// Names the trainer may pick in a free-text picker: approved + their own pending ones whose
// normalized name contains the typed text (normalized the same way as saved names).
export async function searchLookup(kind: SearchableLookup, userId: number, query: string): Promise<LookupOption[]> {
  return lookupsRepository.searchLookups(kind, userId, normalizeLookupName(query), LOOKUP_SEARCH_LIMIT);
}
