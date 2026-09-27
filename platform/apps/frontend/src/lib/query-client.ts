import { QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx never succeeds on retry - only retry network blips / 5xx.
      retry: (failureCount, error) => {
        if (isAxiosError(error) && error.response && error.response.status >= 400 && error.response.status < 500) {
          return false;
        }
        return failureCount < 3;
      },
      // Exponential (2.5s → 5s → 10s, cap 30s) with jitter.
      retryDelay: (attempt) => {
        const base = Math.min(2500 * 2 ** attempt, 30000);
        return base + base * 0.25 * (Math.random() * 2.5 - 1);
      },
    },
    mutations: { retry: false },
  },
});
