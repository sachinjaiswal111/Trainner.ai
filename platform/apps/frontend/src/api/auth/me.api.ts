import type { AdminMe } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function getMe() {
  return apiClient.get<ApiSuccessBody<AdminMe>>("/auth/me");
}
