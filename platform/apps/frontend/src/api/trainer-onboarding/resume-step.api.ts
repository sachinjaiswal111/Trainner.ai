import type { ResumeDetails, ResumeUploaded } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

const RESUME_UPLOAD_PATH = "/trainer-onboarding/resume-upload";

// What was saved (same shape as the upload answer); resume null = nothing uploaded yet.
export function getResumeDetails() {
  return apiClient.get<ApiSuccessBody<ResumeDetails>>(RESUME_UPLOAD_PATH);
}

// ONE call saves the step: multipart `file` (+ optional `linkedinUrl`). The
// backend moves onboarding to step 3 and re-issues the session cookie.
export function uploadResume(input: { file: File; linkedinUrl: string | null }) {
  const form = new FormData();
  form.append("file", input.file);
  if (input.linkedinUrl) form.append("linkedinUrl", input.linkedinUrl);
  // No Content-Type header: the browser sets multipart/form-data with its boundary.
  return apiClient.post<ApiSuccessBody<ResumeUploaded>>(RESUME_UPLOAD_PATH, form);
}
