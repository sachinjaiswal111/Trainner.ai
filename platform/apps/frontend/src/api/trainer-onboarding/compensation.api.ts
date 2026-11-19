import type { Compensation, SaveCompensationDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

const BASE = "/trainer-onboarding/profile-details";

// The trainer's OWN private fee.
export function getCompensation() {
  return apiClient.get<ApiSuccessBody<Compensation>>(`${BASE}/compensation`);
}

export function saveCompensation(dto: SaveCompensationDto) {
  return apiClient.put<ApiSuccessBody<Compensation>>(`${BASE}/compensation`, dto);
}
