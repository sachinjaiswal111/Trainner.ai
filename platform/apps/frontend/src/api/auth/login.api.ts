import type { AuthSession, LoginDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function login(input: LoginDto) {
  return apiClient.post<ApiSuccessBody<AuthSession>>("/auth/login", input);
}
