import { z } from "zod";

// Searchable free-text lookups (step 3 pickers): GET /trainer-onboarding/profile-details/<kind>?q=
// answers up to LOOKUP_SEARCH_LIMIT names the trainer may pick - APPROVED ones plus the trainer's
// OWN pending ones (user decision, like cities). Not listed -> the picker offers "Add", and the
// save sends the typed name (the API reuses a same-name row or adds a PENDING one).
export const LOOKUP_KINDS = [
  "institutions",
  "companies",
  "fields-of-study",
  "specializations",
  "certification-names",
  "issuers",
  "skills",
  "languages", // step 4 - teaching languages
  "training-kinds", // step 4
  "streams", // step 4
] as const;
export type LookupKind = (typeof LOOKUP_KINDS)[number];

export const LOOKUP_SEARCH_LIMIT = 20;
export const LOOKUP_QUERY_MAX_LENGTH = 100;

// ?q= (optional; "" = the first names alphabetically).
export const lookupSearchQueryDto = z.object({
  q: z.string().trim().max(LOOKUP_QUERY_MAX_LENGTH, "Search text is too long").default(""),
});
export type LookupSearchQueryDto = z.infer<typeof lookupSearchQueryDto>;

// One enum_* row.
export interface LookupOption {
  id: number;
  name: string;
}
