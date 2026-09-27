import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function logout() {
  return apiClient.post<ApiSuccessBody<null>>("/auth/logout");
}
