import type { AuthSession, SetPasswordDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function setPassword(input: SetPasswordDto) {
  return apiClient.post<ApiSuccessBody<AuthSession>>("/auth/password/set", input);
}
