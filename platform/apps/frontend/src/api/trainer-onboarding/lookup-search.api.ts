import type { LookupKind, LookupOption } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

const BASE = "/trainer-onboarding/profile-details";

// Approved + the trainer's own pending names matching `q` (starts-with first, max 20).
export function searchLookup(kind: LookupKind, q: string) {
  return apiClient.get<ApiSuccessBody<LookupOption[]>>(`${BASE}/${kind}`, { params: { q } });
}
