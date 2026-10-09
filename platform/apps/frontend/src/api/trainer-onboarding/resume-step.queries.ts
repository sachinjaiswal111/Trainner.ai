import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveResumeStepDto } from "@trainerr/types";
// DUMMY until the backend endpoints exist - then import from "./resume-step.api" instead.
import { getResumeStep, saveResumeStep, uploadResume } from "@/dummyapi/trainer-onboarding/onboarding-steps.dummy";
import { meQuery } from "@/api/auth/me.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 2 saved data: { resume, resumeText, linkedinUrl } (all null = nothing saved / skipped).
export const resumeStepQuery = queryOptions({
  queryKey: onboardingStepKey("resume"),
  queryFn: () => getResumeStep().then((res) => res.data.data),
});

export function useResumeStep() {
  return useQuery(resumeStepQuery);
}

// Uploads the file only; it's attached to the step by useSaveResumeStep (resumeKey).
export function useUploadResume() {
  return useMutation({ mutationFn: (file: File) => uploadResume(file).then((res) => res.data.data) });
}

// Upsert: the backend creates the trainer on the first save, updates afterwards.
export function useSaveResumeStep() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveResumeStepDto) => saveResumeStep(input).then((res) => res.data.data),
    onSuccess: (data) => {
      queryClient.setQueryData(resumeStepQuery.queryKey, data);
      return queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    },
  });
}
