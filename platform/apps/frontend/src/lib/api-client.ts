import axios from "axios";
import { toast } from "@trainerr/ui";
import { env } from "@/config/env.config";
import { useAuthStore } from "@/stores/auth.store";
import { handleUnauthorized } from "@/lib/auth-refresh";
import { isForbiddenError } from "@/types/api.types";

// withCredentials: login / password-set responses SET the refresh cookie.
export const apiClient = axios.create({ baseURL: env.VITE_API_BASE_URL, withCredentials: true });

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // GET-only blanket toast: mutations show their own error toast.
    if (isForbiddenError(error) && error.config?.method?.toLowerCase() === "get") {
      toast.error("You don't have permission for this action", { id: "forbidden-access" });
    }
    return handleUnauthorized(apiClient, error);
  },
);
