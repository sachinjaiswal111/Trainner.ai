import type { AdminOtpRequested, RequestOtpDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function requestOtp(input: RequestOtpDto) {
  return apiClient.post<ApiSuccessBody<AdminOtpRequested>>("/auth/otp/request", input);
}
