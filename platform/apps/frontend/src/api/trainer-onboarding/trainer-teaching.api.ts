import type {
  CompleteTeachingResult,
  SaveSignatureSpecializationDto,
  SaveTeachingAudiencesDto,
  SaveTeachingLanguagesDto,
  SaveTeachingSkillsDto,
  SaveTeachingStreamsDto,
  SaveTeachingTrainingKindsDto,
  TeachingProfile,
  TeachingSkill,
} from "@trainerr/types";
import type { AudienceType } from "@trainerr/enums";
import type { LookupOption } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Onboarding step 4 "Teaching" - the trainer's teaching profile. Each section is its own PUT (replace).
const BASE = "/trainer-onboarding/trainer-teaching";

export function getTeachingProfile() {
  return apiClient.get<ApiSuccessBody<TeachingProfile>>(BASE);
}

// 409 TEACHING_SKILL_IN_USE when a removed skill is still used by an entry (errors[] says where).
export function saveTeachingSkills(dto: SaveTeachingSkillsDto) {
  return apiClient.put<ApiSuccessBody<TeachingSkill[]>>(`${BASE}/skills`, dto);
}

export function saveTeachingAudiences(dto: SaveTeachingAudiencesDto) {
  return apiClient.put<ApiSuccessBody<AudienceType[]>>(`${BASE}/audiences`, dto);
}

export function saveTeachingLanguages(dto: SaveTeachingLanguagesDto) {
  return apiClient.put<ApiSuccessBody<LookupOption[]>>(`${BASE}/languages`, dto);
}

export function saveTeachingTrainingKinds(dto: SaveTeachingTrainingKindsDto) {
  return apiClient.put<ApiSuccessBody<LookupOption[]>>(`${BASE}/training-kinds`, dto);
}

export function saveTeachingStreams(dto: SaveTeachingStreamsDto) {
  return apiClient.put<ApiSuccessBody<LookupOption[]>>(`${BASE}/streams`, dto);
}

export function saveSignatureSpecialization(dto: SaveSignatureSpecializationDto) {
  return apiClient.put<ApiSuccessBody<string | null>>(`${BASE}/signature-specialization`, dto);
}

// Step 4 "Continue": the server checks the required sections and moves the trainer to step 5.
export function completeTeaching() {
  return apiClient.post<ApiSuccessBody<CompleteTeachingResult>>(`${BASE}/complete`);
}
