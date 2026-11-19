import type { DegreeTypeOption, Education, SaveEducationDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";
import { toProofFormData } from "./multipart";

const BASE = "/trainer-onboarding/profile-details";

export function listEducations() {
  return apiClient.get<ApiSuccessBody<Education[]>>(`${BASE}/educations`);
}

// ONE multipart request: the fields + the certificate (required to add, optional to edit:
// no file = keep the stored one).
export function createEducation(dto: SaveEducationDto, proof: File) {
  return apiClient.post<ApiSuccessBody<Education>>(`${BASE}/educations`, toProofFormData(dto, proof));
}

export function updateEducation(id: number, dto: SaveEducationDto, proof: File | null) {
  return apiClient.put<ApiSuccessBody<Education>>(`${BASE}/educations/${id}`, toProofFormData(dto, proof));
}

export function deleteEducation(id: number) {
  return apiClient.delete<ApiSuccessBody<null>>(`${BASE}/educations/${id}`);
}

// Moves the entry to the top (= highest degree); answers the new list.
export function makeHighestEducation(id: number) {
  return apiClient.post<ApiSuccessBody<Education[]>>(`${BASE}/educations/${id}/highest`);
}

export function getDegreeTypes() {
  return apiClient.get<ApiSuccessBody<DegreeTypeOption[]>>(`${BASE}/degree-types`);
}
