import axios from "axios";
import type { AuthSession } from "@trainerr/types";
import { env } from "@/config/env.config";
import type { ApiSuccessBody } from "@/types/api.types";

// BARE axios (not apiClient), so a refresh can never recurse through the
// 401 interceptor. The refresh token rides along as the httpOnly cookie.
export function refreshSession() {
  return axios.post<ApiSuccessBody<AuthSession>>(`${env.VITE_API_BASE_URL}/auth/refresh`, null, { withCredentials: true });
}
