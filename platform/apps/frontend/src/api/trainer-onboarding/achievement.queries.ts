import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveAchievementDto } from "@trainerr/types";
// REAL backend (/trainer-onboarding/profile-details/achievements).
import { createAchievement, deleteAchievement, listAchievements, updateAchievement } from "./achievement.api";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Achievements": newest year first. Proof download links expire - don't keep it long.
export const achievementsQuery = queryOptions({
  queryKey: onboardingStepKey("achievements"),
  queryFn: () => listAchievements().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useAchievements() {
  return useQuery(achievementsQuery);
}

// Each change is its own call; afterwards the list is reloaded (the server decides the order).
function useAfterSave() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: achievementsQuery.queryKey });
}

export function useCreateAchievement() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ dto, proof }: { dto: SaveAchievementDto; proof: File | null }) => createAchievement(dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useUpdateAchievement() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, dto, proof }: { id: number; dto: SaveAchievementDto; proof: File | null }) =>
      updateAchievement(id, dto, proof).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useDeleteAchievement() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (id: number) => deleteAchievement(id).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}
