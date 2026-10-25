import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ResumeDetails } from "@trainerr/types";
import { meQuery } from "@/api/auth/me.queries";
// REAL backend (GET + POST /trainer-onboarding/resume-upload).
import { getResumeDetails, uploadResume } from "./resume-step.api";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 2 saved data: { resume (with a signed download link), linkedinUrl }.
// The download link expires (downloadUrlExpiresInSeconds), so don't cache it for long.
export const resumeStepQuery = queryOptions({
  queryKey: onboardingStepKey("resume"),
  queryFn: () => getResumeDetails().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useResumeStep() {
  return useQuery(resumeStepQuery);
}

// Uploads the file + LinkedIn link = saves the step. Then reloads /user/auth/me
// (the backend re-issued the session cookie with step 3) - awaited, so the next
// step's route guard sees the new step.
export function useUploadResume() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { file: File; linkedinUrl: string | null }) => uploadResume(input).then((res) => res.data.data),
    onSuccess: (data) => {
      queryClient.setQueryData<ResumeDetails>(resumeStepQuery.queryKey, data);
      return queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    },
  });
}
