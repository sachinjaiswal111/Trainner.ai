import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { SaveTeachingSkillsDto, TeachingProfile } from "@trainerr/types";
import { meQuery } from "@/api/auth/me.queries";
import { onboardingStepKey } from "./onboarding-step.keys";
import { invalidateLookupSearches } from "./lookup-search.queries";
import {
  completeTeaching,
  getTeachingProfile,
  saveSignatureSpecialization,
  saveTeachingAudiences,
  saveTeachingLanguages,
  saveTeachingSkills,
  saveTeachingStreams,
  saveTeachingTrainingKinds,
} from "./trainer-teaching.api";

// Step 4 "Teaching": ONE query for the whole profile. Each section saves on its own and writes its
// answer back into this cache (no refetch).
export const teachingProfileQuery = queryOptions({
  queryKey: onboardingStepKey("teaching"),
  queryFn: () => getTeachingProfile().then((res) => res.data.data),
});

export function useTeachingProfile() {
  return useQuery(teachingProfileQuery);
}

// A section's save: patch that one field of the cached profile, and refresh the lookup searches (a
// save may have added pending names).
function useTeachingSave<Dto, Field extends keyof TeachingProfile>(
  field: Field,
  save: (dto: Dto) => Promise<TeachingProfile[Field]>,
) {
  const queryClient: QueryClient = useQueryClient();
  return useMutation({
    mutationFn: save,
    onSuccess: (value) => {
      queryClient.setQueryData<TeachingProfile>(teachingProfileQuery.queryKey, (old) => (old ? { ...old, [field]: value } : old));
      void invalidateLookupSearches(queryClient);
    },
  });
}

// The skills save needs the 409 answer too: the caller reads it from the error.
export function useSaveTeachingSkills() {
  return useTeachingSave<SaveTeachingSkillsDto, "skills">("skills", (dto) => saveTeachingSkills(dto).then((res) => res.data.data));
}

export function useSaveTeachingAudiences() {
  return useTeachingSave("audienceTypes", (dto: Parameters<typeof saveTeachingAudiences>[0]) =>
    saveTeachingAudiences(dto).then((res) => res.data.data),
  );
}

export function useSaveTeachingLanguages() {
  return useTeachingSave("languages", (dto: Parameters<typeof saveTeachingLanguages>[0]) =>
    saveTeachingLanguages(dto).then((res) => res.data.data),
  );
}

export function useSaveTeachingTrainingKinds() {
  return useTeachingSave("trainingKinds", (dto: Parameters<typeof saveTeachingTrainingKinds>[0]) =>
    saveTeachingTrainingKinds(dto).then((res) => res.data.data),
  );
}

export function useSaveTeachingStreams() {
  return useTeachingSave("streams", (dto: Parameters<typeof saveTeachingStreams>[0]) =>
    saveTeachingStreams(dto).then((res) => res.data.data),
  );
}

export function useSaveSignatureSpecialization() {
  return useTeachingSave("signatureSpecialization", (dto: Parameters<typeof saveSignatureSpecialization>[0]) =>
    saveSignatureSpecialization(dto).then((res) => res.data.data),
  );
}

// Step 4 "Continue": on success the session says step 5 - reload `me` BEFORE the caller navigates
// (same reason as the step 3 hook: refetchType "all" for the guards' ensureQueryData).
export function useCompleteTeaching() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => completeTeaching().then((res) => res.data.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQuery.queryKey, refetchType: "all" }),
  });
}
