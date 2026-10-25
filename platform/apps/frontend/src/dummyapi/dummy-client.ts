import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import type { ApiErrorCode } from "@trainerr/types";
import type { ApiErrorBody, ApiSuccessBody } from "@/types/api.types";

// Stand-in transport for endpoints the backend doesn't have yet. Responses and
// errors have the SAME shape as apiClient (axios response with the API envelope,
// AxiosError with ApiErrorBody), so queries and error helpers (getApiErrorMessage,
// getApiErrorCode) don't change when a dummy api file is swapped for a real one.

const LATENCY_MS = 350;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function dummyRespond<T>(data: T, message = "OK"): Promise<AxiosResponse<ApiSuccessBody<T>>> {
  await delay(LATENCY_MS);
  return { data: { success: true, message, data }, status: 200, statusText: "OK", headers: {}, config: { headers: new AxiosHeaders() } };
}

export function dummyError(status: number, message: string, code?: ApiErrorCode, errors?: unknown[]): AxiosError<ApiErrorBody> {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse<ApiErrorBody> = {
    data: { success: false, message, code, errors },
    status,
    statusText: "",
    headers: {},
    config,
  };
  return new AxiosError(message, String(status), config, undefined, response);
}

