import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SaveCertificationDto } from "@trainerr/types";
// REAL backend (/trainer-onboarding/profile-details/certifications).
import { createCertification, deleteCertification, listCertifications, updateCertification } from "./certification.api";
import { invalidateLookupSearches } from "./lookup-search.queries";
import { onboardingStepKey } from "./onboarding-step.keys";

// Step 3 "Certifications": newest issue first. File download links expire - don't keep it long.
export const certificationsQuery = queryOptions({
  queryKey: onboardingStepKey("certifications"),
  queryFn: () => listCertifications().then((res) => res.data.data),
  staleTime: 60_000,
});

export function useCertifications() {
  return useQuery(certificationsQuery);
}

// Each change is its own call; afterwards the list reloads, and new certification/issuer
// names show up in the trainer's own search results.
function useAfterSave() {
  const queryClient = useQueryClient();
  return () => Promise.all([queryClient.invalidateQueries({ queryKey: certificationsQuery.queryKey }), invalidateLookupSearches(queryClient)]);
}

export function useCreateCertification() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ dto, file }: { dto: SaveCertificationDto; file: File | null }) => createCertification(dto, file).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useUpdateCertification() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, dto, file }: { id: number; dto: SaveCertificationDto; file: File | null }) =>
      updateCertification(id, dto, file).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}

export function useDeleteCertification() {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (id: number) => deleteCertification(id).then((res) => res.data.data),
    onSuccess: afterSave,
  });
}
