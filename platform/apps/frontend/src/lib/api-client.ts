import axios from "axios";
import { toast } from "@trainerr/ui";
import { env } from "@/config/env.config";
import { handleUnauthorized } from "@/lib/session-expired";
import { isForbiddenError } from "@/types/api.types";

// withCredentials: the httpOnly session cookie is the ONLY credential - the
// browser sends it, the backend sets/renews/clears it. No Authorization header.
export const apiClient = axios.create({ baseURL: env.VITE_API_BASE_URL, withCredentials: true });

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // GET-only blanket toast: mutations show their own error toast.
    if (isForbiddenError(error) && error.config?.method?.toLowerCase() === "get") {
      toast.error("You don't have permission for this action", { id: "forbidden-access" });
    }
    return handleUnauthorized(error);
  },
);
