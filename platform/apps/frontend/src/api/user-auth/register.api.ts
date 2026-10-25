import type { RegisterOtpRequested, RegisterRequestOtpDto, RegisterVerifyDto, UserSessionInfo } from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// The whole form is validated here and the code goes to WhatsApp.
export function requestRegisterOtp(input: RegisterRequestOtpDto) {
  return apiClient.post<ApiSuccessBody<RegisterOtpRequested>>("/user/auth/register/request-otp", input);
}

// Creates the account; the backend sets the httpOnly session cookie.
export function verifyRegistration(input: RegisterVerifyDto) {
  return apiClient.post<ApiSuccessBody<UserSessionInfo>>("/user/auth/register/verify", input);
}
