import type { ApiErrorCode } from "../errors/api-error-code";

// Wire envelope produced by @trainerr/http. The frontend types axios responses with these.
export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiFailure {
  success: false;
  code?: ApiErrorCode;
  message: string;
  errors?: unknown[];
}
