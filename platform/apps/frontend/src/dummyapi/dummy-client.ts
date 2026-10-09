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

// Fake DB table persisted in localStorage (survives reloads on this device).
// Storage can be unavailable (private mode) - then it is memory-only.
export function dummyTable<T>(name: string) {
  const key = `trainerr.dummyapi.${name}`;
  let memory: Record<string, T> = {};
  const readAll = (): Record<string, T> => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, T>;
    } catch {
      return memory;
    }
  };
  return {
    all: (): T[] => Object.values(readAll()),
    get: (id: string): T | undefined => readAll()[id],
    put: (id: string, row: T): T => {
      const all = { ...readAll(), [id]: row };
      memory = all;
      try {
        localStorage.setItem(key, JSON.stringify(all));
      } catch {
        // memory-only fallback
      }
      return row;
    },
    remove: (id: string): void => {
      const rest = readAll();
      delete rest[id];
      memory = rest;
      try {
        localStorage.setItem(key, JSON.stringify(rest));
      } catch {
        // memory-only fallback
      }
    },
  };
}
