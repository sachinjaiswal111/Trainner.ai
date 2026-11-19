import type { Achievement, SaveAchievementDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";
import { toProofFormData } from "./multipart";

const BASE = "/trainer-onboarding/profile-details";

export function listAchievements() {
  return apiClient.get<ApiSuccessBody<Achievement[]>>(`${BASE}/achievements`);
}

// ONE multipart request: the fields + an optional proof file.
export function createAchievement(dto: SaveAchievementDto, proof: File | null) {
  return apiClient.post<ApiSuccessBody<Achievement>>(`${BASE}/achievements`, toProofFormData(dto, proof));
}

// No file = keep the saved proof, unless dto.removeProof.
export function updateAchievement(id: number, dto: SaveAchievementDto, proof: File | null) {
  return apiClient.put<ApiSuccessBody<Achievement>>(`${BASE}/achievements/${id}`, toProofFormData(dto, proof));
}

export function deleteAchievement(id: number) {
  return apiClient.delete<ApiSuccessBody<null>>(`${BASE}/achievements/${id}`);
}
