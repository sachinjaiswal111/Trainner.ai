import type { Me } from "@trainerr/types";
import { meQuery } from "@/api/auth/me.queries";
import { queryClient } from "@/lib/query-client";

// The session itself is the httpOnly cookie (set/cleared by the backend);
// the frontend only mirrors GET /user/auth/me in the query cache.

// Sign-in response = Me: cache it so guards don't refetch.
export function startSession(me: Me) {
  queryClient.setQueryData(meQuery.queryKey, me);
}

// Logged out (logout or any 401): drop all server data, remember "signed out".
export function endSession() {
  queryClient.clear();
  queryClient.setQueryData(meQuery.queryKey, null);
}
