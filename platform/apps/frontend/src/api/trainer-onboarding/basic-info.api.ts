import type { BasicInfo, SaveBasicInfoDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

const BASIC_INFO_PATH = "/trainer-onboarding/profile-details/basic-information";

// What was saved; every field null = nothing yet.
export function getBasicInfo() {
  return apiClient.get<ApiSuccessBody<BasicInfo>>(BASIC_INFO_PATH);
}

// ONE multipart request: the text fields + (only when a new one was cropped) `photo`.
// null is sent as "" (= "clear it"); undefined fields (the unused half of the city
// choice) are left out.
export function saveBasicInfo(input: { fields: SaveBasicInfoDto; photo: Blob | null }) {
  const form = new FormData();
  for (const [key, value] of Object.entries(input.fields)) {
    if (value !== undefined) form.append(key, value === null ? "" : String(value));
  }
  if (input.photo) form.append("photo", input.photo, "profile-photo.jpg");
  // No Content-Type header: the browser sets multipart/form-data with its boundary.
  return apiClient.put<ApiSuccessBody<BasicInfo>>(BASIC_INFO_PATH, form);
}
