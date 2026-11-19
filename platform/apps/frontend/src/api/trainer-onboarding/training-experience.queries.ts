import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveTrainingExperienceDto, SaveTrainingStatsDto, TrainingStats } from "@trainerr/types";
// REAL backend (/trainer-onboarding/profile-details/training-experiences (+ /stats) + delivery-modes).
import {
  createTrainingExperience,
  deleteTrainingExperience,
  getDeliveryModes,
  getTrainingStats,
  listTrainingExperiences,
  saveTrainingStats,
  updateTrainingExperience,
} from "./training-experience.api";
import { invalidateLookupSearches } from "./lookup-search.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Training experience": the trainer's list (ongoing first, then most recent).
// Proof download links expire - don't keep the list for long.
export const trainingExperiencesQuery = queryOptions({
  queryKey: onboardingStepKey("training-experiences"),
  queryFn: () => listTrainingExperiences().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useTrainingExperiences() {
  return useQuery(trainingExperiencesQuery);
}

// online / offline - fixed list, load once.
export function useDeliveryModes() {
  return useQuery({
    queryKey: ["trainer-onboarding", "lookups", "delivery-modes"],
    queryFn: () => getDeliveryModes().then((res) => res.data.data),
    staleTime: Infinity,
  });
}

// Each change is its own call; afterwards the list is reloaded (the server decides the order).
function useAfterSave() {
  const queryClient = useQueryClient();
  // A new institution/company name is now in the trainer's own search results.
  return () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: trainingExperiencesQuery.queryKey }), invalidateLookupSearches(queryClient)]);
}

export function useCreateTrainingExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ dto, proof }: { dto: SaveTrainingExperienceDto; proof: File }) =>
      createTrainingExperience(dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useUpdateTrainingExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, dto, proof }: { id: number; dto: SaveTrainingExperienceDto; proof: File | null }) =>
      updateTrainingExperience(id, dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useDeleteTrainingExperience() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (id: number) => deleteTrainingExperience(id).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

// The self-declared totals (sessions / students).
export const trainingStatsQuery = queryOptions({
  queryKey: onboardingStepKey("training-stats"),
  queryFn: () => getTrainingStats().then((res) => res.data.data),
});

export function useTrainingStats() {
  return useQuery(trainingStatsQuery);
}

// The answer (= what is stored now) replaces the cache - no refetch.
export function useSaveTrainingStats() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SaveTrainingStatsDto) => saveTrainingStats(dto).then((res) => res.data.data),
    onSuccess: (data) => queryClient.setQueryData<TrainingStats>(trainingStatsQuery.queryKey, data),
  });
}
