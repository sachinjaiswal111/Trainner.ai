import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Education, SaveEducationDto } from "@trainerr/types";
// REAL backend (/trainer-onboarding/profile-details/educations + degree-types).
import {
  createEducation,
  deleteEducation,
  getDegreeTypes,
  listEducations,
  makeHighestEducation,
  updateEducation,
} from "./education.api";
import { invalidateLookupSearches } from "./lookup-search.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Education": the trainer's degrees, highest first. Certificate links expire -
// don't keep the list for long.
export const educationsQuery = queryOptions({
  queryKey: onboardingStepKey("educations"),
  queryFn: () => listEducations().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useEducations() {
  return useQuery(educationsQuery);
}

// The degree dropdown (seeded list) - load once.
export function useDegreeTypes() {
  return useQuery({
    queryKey: ["trainer-onboarding", "lookups", "degree-types"],
    queryFn: () => getDegreeTypes().then((res) => res.data.data),
    staleTime: Infinity,
  });
}

// Each change is its own call; afterwards the list is reloaded (the server decides the order).
function useAfterSave() {
  const queryClient = useQueryClient();
  // New field/specialization/institution names are now in the trainer's own search results.
  return () => Promise.all([queryClient.invalidateQueries({ queryKey: educationsQuery.queryKey }), invalidateLookupSearches(queryClient)]);
}

export function useCreateEducation() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ dto, proof }: { dto: SaveEducationDto; proof: File }) => createEducation(dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useUpdateEducation() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, dto, proof }: { id: number; dto: SaveEducationDto; proof: File | null }) =>
      updateEducation(id, dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useDeleteEducation() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (id: number) => deleteEducation(id).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

// The answer is the reordered list - it replaces the cache (no refetch).
export function useMakeHighestEducation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => makeHighestEducation(id).then((res) => res.data.data),
    onSuccess: (data) => queryClient.setQueryData<Education[]>(educationsQuery.queryKey, data),
  });
}
