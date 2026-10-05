import type { AuthSession, AdminLoginDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function login(input: AdminLoginDto) {
  return apiClient.post<ApiSuccessBody<AuthSession>>("/auth/admin-login", input);
}
