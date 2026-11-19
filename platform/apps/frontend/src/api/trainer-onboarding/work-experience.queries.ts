import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveWorkExperienceDto } from "@trainerr/types";
// REAL backend (/trainer-onboarding/profile-details/work-experiences + employment-types).
import {
  createWorkExperience,
  deleteWorkExperience,
  getEmploymentTypes,
  listWorkExperiences,
  updateWorkExperience,
} from "./work-experience.api";
import { citiesKey } from "./location.queries";
import { invalidateLookupSearches } from "./lookup-search.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Work experience": the trainer's list (current roles first, then most recent).
// Proof download links expire - don't keep the list for long.
export const workExperiencesQuery = queryOptions({
  queryKey: onboardingStepKey("work-experiences"),
  queryFn: () => listWorkExperiences().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useWorkExperiences() {
  return useQuery(workExperiencesQuery);
}

// Full-time, Part-time ... - fixed list, load once.
export function useEmploymentTypes() {
  return useQuery({
    queryKey: ["trainer-onboarding", "lookups", "employment-types"],
    queryFn: () => getEmploymentTypes().then((res) => res.data.data),
    staleTime: Infinity,
  });
}

// Each change is its own call; afterwards the list is reloaded (the server decides the
// order), and a newly added city refreshes that state's city list.
function useAfterSave() {
  const queryClient = useQueryClient();
  return (dto?: SaveWorkExperienceDto) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: workExperiencesQuery.queryKey }),
      invalidateLookupSearches(queryClient),
      dto?.newCityName && dto.stateId ? queryClient.invalidateQueries({ queryKey: citiesKey(dto.stateId) }) : undefined,
    ]);
}

export function useCreateWorkExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ dto, proof }: { dto: SaveWorkExperienceDto; proof: File }) =>
      createWorkExperience(dto, proof).then((res) => res.data.data),
    onSuccess: (_data, { dto }) => afterSave(dto),
  });
}

export function useUpdateWorkExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, dto, proof }: { id: number; dto: SaveWorkExperienceDto; proof: File | null }) =>
      updateWorkExperience(id, dto, proof).then((res) => res.data.data),
    onSuccess: (_data, { dto }) => afterSave(dto),
  });
}

export function useDeleteWorkExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (id: number) => deleteWorkExperience(id).then((res) => res.data.data),
    onSuccess: () => afterSave(),
  });
}
