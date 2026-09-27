import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { ADMIN_ROLES } from "@trainerr/permissions";
import { AppShell } from "@/components/app-shell";
import { ROUTE_PATHS } from "./route-paths";
import { requireRole, redirectIfAuthenticated } from "./guards";

export const router = createBrowserRouter([
  {
    path: ROUTE_PATHS.ROOT,
    element: <Outlet />,
    HydrateFallback: () => null, // loaders resolve synchronously (see main.tsx)
    children: [
      { index: true, element: <Navigate to={ROUTE_PATHS.DASHBOARD} replace /> },
      {
        path: ROUTE_PATHS.LOGIN,
        loader: redirectIfAuthenticated,
        lazy: () => import("@/app/auth/pages/login.page").then((m) => ({ Component: m.default })),
      },
      {
        path: ROUTE_PATHS.SET_PASSWORD,
        loader: redirectIfAuthenticated,
        lazy: () => import("@/app/auth/pages/set-password.page").then((m) => ({ Component: m.default })),
      },
      {
        // Every admin role; narrow per route with requireRole(...) as features land.
        loader: requireRole(...ADMIN_ROLES),
        element: <AppShell />,
        children: [
          {
            path: ROUTE_PATHS.DASHBOARD,
            lazy: () => import("@/app/dashboard/pages/dashboard.page").then((m) => ({ Component: m.default })),
          },
        ],
      },
      {
        path: ROUTE_PATHS.UNAUTHORIZED,
        lazy: () => import("@/app/shared/pages/unauthorized.page").then((m) => ({ Component: m.default })),
      },
      { path: "*", lazy: () => import("@/app/shared/pages/not-found.page").then((m) => ({ Component: m.default })) },
    ],
  },
]);
