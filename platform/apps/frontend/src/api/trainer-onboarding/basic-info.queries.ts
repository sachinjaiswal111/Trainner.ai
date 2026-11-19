import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BasicInfo, SaveBasicInfoDto } from "@trainerr/types";
// REAL backend (GET + PUT /trainer-onboarding/profile-details/basic-information).
import { getBasicInfo, saveBasicInfo } from "./basic-info.api";
import { citiesKey } from "./location.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Basic information": the saved data (photo = signed link that expires, so short staleTime).
export const basicInfoQuery = queryOptions({
  queryKey: onboardingStepKey("basic-info"),
  queryFn: () => getBasicInfo().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useBasicInfo() {
  return useQuery(basicInfoQuery);
}

// Saves the section; the answer (= what is stored now) replaces the cache, so the
// form resets to it without a refetch. A newly added city now belongs to the state's
// list - that list is refetched.
export function useSaveBasicInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { fields: SaveBasicInfoDto; photo: Blob | null }) => saveBasicInfo(input).then((res) => res.data.data),
    onSuccess: (data, input) => {
      queryClient.setQueryData<BasicInfo>(basicInfoQuery.queryKey, data);
      if (input.fields.newCityName && data.city) {
        return queryClient.invalidateQueries({ queryKey: citiesKey(data.city.state.id) });
      }
    },
  });
}
