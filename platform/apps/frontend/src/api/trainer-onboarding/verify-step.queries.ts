import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveVerifyStepDto } from "@trainerr/types";
// DUMMY until the backend endpoints exist - then import from "./verify-step.api" instead.
import { getVerifyStep, saveVerifyStep } from "@/dummyapi/trainer-onboarding/onboarding-steps.dummy";
import { meQuery } from "@/api/auth/me.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 1 saved data: { whatsappNumber, email }.
export const verifyStepQuery = queryOptions({
  queryKey: onboardingStepKey("verify"),
  queryFn: () => getVerifyStep().then((res) => res.data.data),
});

export function useVerifyStep(enabled: boolean) {
  return useQuery({ ...verifyStepQuery, enabled });
}

export function useSaveVerifyStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveVerifyStepDto) => saveVerifyStep(input).then((res) => res.data.data),
    // Response = the step's saved data. Then reload /auth/me (the step may have moved on) -
    // awaited, so the next step's route guard sees the new step.
    onSuccess: (data) => {
      queryClient.setQueryData(verifyStepQuery.queryKey, data);
      return queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    },
  });
}
