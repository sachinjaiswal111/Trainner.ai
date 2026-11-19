import type { CompleteProfileDetailsResult } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Step 3 "Continue": the server checks the required sections and moves the trainer to step 4
// (re-issuing the session cookie). Fails with ONBOARDING_INCOMPLETE + the missing sections.
export function completeProfileDetails() {
  return apiClient.post<ApiSuccessBody<CompleteProfileDetailsResult>>("/trainer-onboarding/profile-details/complete");
}
