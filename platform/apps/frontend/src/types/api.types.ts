import { isAxiosError } from "axios";
import type { ApiErrorCode, ApiFailure, ApiSuccess } from "@trainerr/types";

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
