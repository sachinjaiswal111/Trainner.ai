import { queryOptions, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import type { Me } from "@trainerr/types";
// DUMMY until the backend endpoint exists - then import from "./me.api" instead.
import { getMe } from "@/dummyapi/auth/auth.dummy";
import { meQueryKey } from "./auth.types";

// GET /auth/me = THE session. The httpOnly session cookie rides along; the
// frontend holds no token. null = not signed in (401). Route guards read it via
// queryClient.ensureQueryData(meQuery), components via useMe().
export const meQuery = queryOptions({
  queryKey: meQueryKey,
  queryFn: async (): Promise<Me | null> => {
    try {
      const res = await getMe();
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) return null;
      throw error;
    }
  },
  staleTime: 5 * 60_000,
});

export function useMe() {
  return useQuery(meQuery);
}
