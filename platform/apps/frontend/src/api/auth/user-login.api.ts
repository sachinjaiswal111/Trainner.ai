import type {
  RequestUserOtpDto,
  UserOtpLoginDto,
  UserOtpRequested,
  UserPasswordLoginDto,
  UserSessionInfo,
} from "@trainerr/types";
import { apiClient } from "@/lib/api-client";
import type { ApiSuccessBody } from "@/types/api.types";

// Buyer + trainer login (POST /user/auth/login/*). Both sign-ins answer
// UserSessionInfo and set the httpOnly session cookie.

// 401 INVALID_CREDENTIALS = unknown number OR wrong password (same answer).
export function passwordLogin(input: UserPasswordLoginDto) {
  return apiClient.post<ApiSuccessBody<UserSessionInfo>>("/user/auth/login/password", input);
}

// 404 USER_NOT_REGISTERED = no account with this number.
export function requestUserOtp(input: RequestUserOtpDto) {
  return apiClient.post<ApiSuccessBody<UserOtpRequested>>("/user/auth/login/request-otp", input);
}

export function otpLogin(input: UserOtpLoginDto) {
  return apiClient.post<ApiSuccessBody<UserSessionInfo>>("/user/auth/login/verify-otp", input);
}
