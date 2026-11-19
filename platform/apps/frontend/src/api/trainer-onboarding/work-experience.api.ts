import type { EmploymentTypeOption, SaveWorkExperienceDto, WorkExperience } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";
import { toProofFormData } from "./multipart";

const BASE = "/trainer-onboarding/profile-details";

export function listWorkExperiences() {
  return apiClient.get<ApiSuccessBody<WorkExperience[]>>(`${BASE}/work-experiences`);
}

// ONE multipart request: the fields + the proof file (required to add, optional to edit:
// no file = keep the stored proof).
export function createWorkExperience(dto: SaveWorkExperienceDto, proof: File) {
  return apiClient.post<ApiSuccessBody<WorkExperience>>(`${BASE}/work-experiences`, toProofFormData(dto, proof));
}

export function updateWorkExperience(id: number, dto: SaveWorkExperienceDto, proof: File | null) {
  return apiClient.put<ApiSuccessBody<WorkExperience>>(`${BASE}/work-experiences/${id}`, toProofFormData(dto, proof));
}

export function deleteWorkExperience(id: number) {
  return apiClient.delete<ApiSuccessBody<null>>(`${BASE}/work-experiences/${id}`);
}

export function getEmploymentTypes() {
  return apiClient.get<ApiSuccessBody<EmploymentTypeOption[]>>(`${BASE}/employment-types`);
}
