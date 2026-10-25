import type { AxiosError } from "axios";
import { isAdminRole } from "@trainerr/permissions";
import { meQuery } from "@/api/auth/me.queries";
import { queryClient } from "@/lib/query-client";
import { endSession } from "@/lib/session";
import { router } from "@/routes/router";
import { ROUTE_PATHS } from "@/routes/route-paths";

// A 401 on these means "wrong input" or "not signed in yet", not "session expired" -
// let the caller see the real error.
const NO_LOGOUT_URLS = ["/auth/admin-login", "/auth/otp/request", "/auth/user/", "/user/auth/", "/trainer-verification/"];

// Any other 401 = the session cookie expired / was revoked: sign out locally and
// send the user to where they sign in again (admins -> admin login, buyers/trainers -> /login).
export function handleUnauthorized(error: AxiosError) {
  const url = error.config?.url ?? "";
  if (error.response?.status === 401 && !NO_LOGOUT_URLS.some((u) => url.includes(u))) {
    const me = queryClient.getQueryData(meQuery.queryKey);
    endSession();
    void router.navigate(me && isAdminRole(me.role) ? ROUTE_PATHS.ADMIN_LOGIN : ROUTE_PATHS.LOGIN, { replace: true });
  }
  return Promise.reject(error);
}
