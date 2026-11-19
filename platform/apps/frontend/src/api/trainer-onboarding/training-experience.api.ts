import type {
  DeliveryModeOption,
  SaveTrainingExperienceDto,
  SaveTrainingStatsDto,
  TrainingExperience,
  TrainingStats,
} from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";
import { toProofFormData } from "./multipart";

const BASE = "/trainer-onboarding/profile-details";

export function listTrainingExperiences() {
  return apiClient.get<ApiSuccessBody<TrainingExperience[]>>(`${BASE}/training-experiences`);
}

// ONE multipart request: the fields + the proof file (required to add, optional to edit:
// no file = keep the stored proof).
export function createTrainingExperience(dto: SaveTrainingExperienceDto, proof: File) {
  return apiClient.post<ApiSuccessBody<TrainingExperience>>(`${BASE}/training-experiences`, toProofFormData(dto, proof));
}

export function updateTrainingExperience(id: number, dto: SaveTrainingExperienceDto, proof: File | null) {
  return apiClient.put<ApiSuccessBody<TrainingExperience>>(`${BASE}/training-experiences/${id}`, toProofFormData(dto, proof));
}

export function deleteTrainingExperience(id: number) {
  return apiClient.delete<ApiSuccessBody<null>>(`${BASE}/training-experiences/${id}`);
}

export function getTrainingStats() {
  return apiClient.get<ApiSuccessBody<TrainingStats>>(`${BASE}/training-experiences/stats`);
}

export function saveTrainingStats(dto: SaveTrainingStatsDto) {
  return apiClient.put<ApiSuccessBody<TrainingStats>>(`${BASE}/training-experiences/stats`, dto);
}

export function getDeliveryModes() {
  return apiClient.get<ApiSuccessBody<DeliveryModeOption[]>>(`${BASE}/delivery-modes`);
}
