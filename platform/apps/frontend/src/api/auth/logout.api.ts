import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Clears the httpOnly session cookie (JS can't). Always 200, even without a session.
export function logout() {
  return apiClient.post<ApiSuccessBody<null>>("/user/auth/logout");
}
