import { useMutation, useQueryClient } from "@tanstack/react-query";
import { meQuery } from "@/api/auth/me.queries";
// REAL backend (POST /trainer-onboarding/profile-details/complete).
import { completeProfileDetails } from "./profile-details-complete.api";

// On success the session (and /user/auth/me) now says step 4 - reload `me` BEFORE the caller
// navigates, so the step 4 route guard sees it. refetchType "all": the guards read it with
// ensureQueryData, which would happily return a stale cached copy of an unwatched query.
export function useCompleteProfileDetails() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => completeProfileDetails().then((res) => res.data.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQuery.queryKey, refetchType: "all" }),
  });
}
