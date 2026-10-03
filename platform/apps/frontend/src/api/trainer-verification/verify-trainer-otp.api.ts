import type { TrainerWhatsAppVerified, VerifyTrainerOtpDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

export function verifyTrainerOtp(input: VerifyTrainerOtpDto) {
  return apiClient.post<ApiSuccessBody<TrainerWhatsAppVerified>>("/trainer-verification/otp/verify", input);
}
