import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Compensation, SaveCompensationDto } from "@trainerr/types";
// REAL backend (GET + PUT /trainer-onboarding/profile-details/compensation).
import { getCompensation, saveCompensation } from "./compensation.api";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Your usual fee" (private).
export const compensationQuery = queryOptions({
  queryKey: onboardingStepKey("compensation"),
  queryFn: () => getCompensation().then((res) => res.data.data),
});

export function useCompensation() {
  return useQuery(compensationQuery);
}

// The answer (= what is stored now) replaces the cache - no refetch.
export function useSaveCompensation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SaveCompensationDto) => saveCompensation(dto).then((res) => res.data.data),
    onSuccess: (data) => queryClient.setQueryData<Compensation>(compensationQuery.queryKey, data),
  });
}
