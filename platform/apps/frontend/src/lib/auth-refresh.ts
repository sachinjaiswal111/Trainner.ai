import type { AxiosError, AxiosInstance } from "axios";
import { refreshSession } from "@/api/auth/refresh.api";
import { useAuthStore } from "@/stores/auth.store";
import { router } from "@/routes/router";
import { ROUTE_PATHS } from "@/routes/route-paths";

declare module "axios" {
  interface InternalAxiosRequestConfig { _retry?: boolean }
}

// A 401 on these means "wrong input", not "session expired" - let the form
// see the real error.
const NO_REFRESH_URLS = ["/auth/login", "/auth/password/set", "/auth/otp/request"];

let refreshPromise: Promise<string> | null = null;

export async function handleUnauthorized(client: AxiosInstance, error: AxiosError) {
  const original = error.config;
  if (!original || error.response?.status !== 401) return Promise.reject(error);
  if (NO_REFRESH_URLS.some((url) => original.url?.includes(url))) return Promise.reject(error);

  // Flag on the config (not a WeakSet): axios clones config per request.
  if (original._retry) {
    clearSessionAndRedirect();
    return Promise.reject(error);
  }
  original._retry = true;

  try {
    const accessToken = await getOrStartRefresh();
    original.headers.Authorization = `Bearer ${accessToken}`;
    return client(original);
  } catch {
    clearSessionAndRedirect();
    return Promise.reject(error);
  }
}

// Single-flight: a burst of concurrent 401s triggers exactly one refresh.
export function getOrStartRefresh(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function performRefresh(): Promise<string> {
  const { data } = await refreshSession();
  useAuthStore.getState().setSession(data.data);
  return data.data.accessToken;
}

function clearSessionAndRedirect() {
  useAuthStore.getState().clearSession();
  void router.navigate(ROUTE_PATHS.LOGIN, { replace: true });
}
