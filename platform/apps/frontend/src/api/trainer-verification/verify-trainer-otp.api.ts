import type { Me, VerifyTrainerOtpDto } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Verifying signs the trainer in: sets the httpOnly session cookie, body = Me.
export function verifyTrainerOtp(input: VerifyTrainerOtpDto) {
  return apiClient.post<ApiSuccessBody<Me>>("/trainer-verification/otp/verify", input);
}
