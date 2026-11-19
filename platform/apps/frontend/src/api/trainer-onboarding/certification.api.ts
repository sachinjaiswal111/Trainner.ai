import type { Certification, SaveCertificationDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";
import { toProofFormData } from "./multipart";

const BASE = "/trainer-onboarding/profile-details";

export function listCertifications() {
  return apiClient.get<ApiSuccessBody<Certification[]>>(`${BASE}/certifications`);
}

// ONE multipart request: the fields + an optional certificate file (a file or a link is required).
export function createCertification(dto: SaveCertificationDto, file: File | null) {
  return apiClient.post<ApiSuccessBody<Certification>>(`${BASE}/certifications`, toProofFormData(dto, file));
}

// No file = keep the saved one, unless dto.removeFile.
export function updateCertification(id: number, dto: SaveCertificationDto, file: File | null) {
  return apiClient.put<ApiSuccessBody<Certification>>(`${BASE}/certifications/${id}`, toProofFormData(dto, file));
}

export function deleteCertification(id: number) {
  return apiClient.delete<ApiSuccessBody<null>>(`${BASE}/certifications/${id}`);
}
