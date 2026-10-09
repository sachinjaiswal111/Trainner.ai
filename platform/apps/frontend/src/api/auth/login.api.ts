import type { AdminLoginDto, Me } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Sets the httpOnly session cookie; the body is the signed-in account.
export function login(input: AdminLoginDto) {
  return apiClient.post<ApiSuccessBody<Me>>("/auth/admin-login", input);
}
