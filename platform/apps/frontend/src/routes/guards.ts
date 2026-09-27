import { redirect, type LoaderFunction } from "react-router-dom";
import { ADMIN_ROLE, type AdminRole } from "@trainerr/permissions";
import { useAuthStore } from "@/stores/auth.store";
import { ROUTE_PATHS } from "./route-paths";

export function homePathFor(role: AdminRole): string {
  switch (role) {
    case ADMIN_ROLE.SUPER_ADMIN:
    case ADMIN_ROLE.ADMIN:
    case ADMIN_ROLE.VERIFIER:
      return ROUTE_PATHS.DASHBOARD;
    default:
      return assertNever(role); // adding a role without a home path = compile error
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled role: ${String(value)}`);
}

// Synchronous: safe because main.tsx rehydrated the store before the router existed.
export function requireRole(...roles: AdminRole[]): LoaderFunction {
  return () => {
    const { status, user } = useAuthStore.getState();
    if (status !== "authenticated" || !user) throw redirect(ROUTE_PATHS.LOGIN);
    if (!roles.includes(user.role)) throw redirect(ROUTE_PATHS.UNAUTHORIZED);
    return null;
  };
}

export const redirectIfAuthenticated: LoaderFunction = () => {
  const { status, user } = useAuthStore.getState();
  if (status === "authenticated" && user) throw redirect(homePathFor(user.role));
  return null;
};
