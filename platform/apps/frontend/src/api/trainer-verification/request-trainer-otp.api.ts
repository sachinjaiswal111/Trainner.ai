import type { RequestTrainerOtpDto, TrainerOtpRequested } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function requestTrainerOtp(input: RequestTrainerOtpDto) {
  return apiClient.post<ApiSuccessBody<TrainerOtpRequested>>("/trainer-verification/otp/request", input);
}
