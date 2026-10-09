import { isAxiosError } from "axios";
import { API_ERROR_CODE, type ApiErrorCode, type ApiFailure, type ApiSuccess, type TrainerOtpCooldownDetail } from "@trainerr/types";

// Envelope shapes come from @trainerr/types - never hand-typed here.
export type ApiSuccessBody<T> = ApiSuccess<T>;
export type ApiErrorBody = ApiFailure;

// Branch on the CODE, never on message text.
export function getApiErrorCode(error: unknown): ApiErrorCode | undefined {
  return isAxiosError(error) ? (error.response?.data as ApiErrorBody | undefined)?.code : undefined;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (isAxiosError<ApiErrorBody>(error) && error.response?.data?.message) return error.response.data.message;
  return fallback;
}

export function isForbiddenError(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 403;
}

// Seconds to wait from an OTP_RESEND_COOLDOWN (429) failure, if that's what it is.
export function getOtpCooldownSeconds(error: unknown): number | undefined {
  if (getApiErrorCode(error) !== API_ERROR_CODE.OTP_RESEND_COOLDOWN || !isAxiosError<ApiErrorBody>(error)) return undefined;
  return (error.response?.data.errors?.[0] as TrainerOtpCooldownDetail | undefined)?.retryAfterSeconds;
}
