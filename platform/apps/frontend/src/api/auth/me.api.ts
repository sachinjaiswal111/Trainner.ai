import type { Me } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function getMe() {
  return apiClient.get<ApiSuccessBody<Me>>("/user/auth/me");
}
