import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { ADMIN_ROLES, USER_ROLE } from "@trainerr/permissions";
import { AppShell } from "@/components/app-shell";
import { ROUTE_PATHS } from "./route-paths";
import {
  requireRole,
  redirectIfAuthenticated,
  redirectToOnboardingStep,
  requireOnboardingAccess,
  requireOnboardingComplete,
  requireOnboardingStep,
} from "./guards";

export const router = createBrowserRouter([
  {
    path: ROUTE_PATHS.ROOT,
    element: <Outlet />,
    HydrateFallback: () => null, // loaders read the session settled in main.tsx (cached /user/auth/me)
    children: [
      {
        index: true,
        loader: redirectIfAuthenticated,
        lazy: () =>
          import("@/app/landing/LandingPage").then((m) => ({
            Component: m.default,
          })),
      },
      {
        // Buyer + trainer login (WhatsApp number + password / OTP).
        path: ROUTE_PATHS.LOGIN,
        loader: redirectIfAuthenticated,
        lazy: () =>
          import("@/app/auth/pages/LoginPage").then((m) => ({
            Component: m.default,
          })),
      },
      {
        path: ROUTE_PATHS.ADMIN_LOGIN,
        loader: redirectIfAuthenticated,
        lazy: () =>
          import("@/app/auth/pages/AdminLoginPage").then((m) => ({
            Component: m.default,
          })),
      },
      {
        // Every admin role; narrow per route with requireRole(...) as features land.
        loader: requireRole(ADMIN_ROLES, ROUTE_PATHS.ADMIN_LOGIN),
        element: <AppShell />,
        children: [
          {
            path: ROUTE_PATHS.DASHBOARD,
            lazy: () =>
              import("@/app/dashboard/pages/dashboard.page").then((m) => ({
                Component: m.default,
              })),
          },
        ],
      },
      {
        // Buyer home (placeholder).
        path: ROUTE_PATHS.HOME,
        loader: requireRole([USER_ROLE.BUYER]),
        lazy: () =>
          import("@/app/home/HomePage").then((m) => ({
            Component: m.default,
          })),
      },
      {
        // Trainer home once onboarding is finished (/user/auth/me onboardingStep > 7). Dummy for now.
        path: ROUTE_PATHS.TRAINER_HOME,
        loader: requireOnboardingComplete,
        lazy: () =>
          import("@/app/auth/DummyPage").then((m) => ({
            Component: m.default,
          })),
      },
      {
        // Old link: verification now lives inside onboarding.
        path: ROUTE_PATHS.TRAINER_VERIFY_WHATSAPP,
        element: <Navigate to={ROUTE_PATHS.TRAINER_ONBOARDING} replace />,
      },
      {
        // Layout (navbar + progress bar); each child is one step of ONBOARDING_STEPS.
        path: ROUTE_PATHS.TRAINER_ONBOARDING,
        loader: requireOnboardingAccess,
        lazy: () =>
          import("@/app/trainer-onboarding/Onboarding").then((m) => ({
            Component: m.default,
          })),
        children: [
          { index: true, loader: redirectToOnboardingStep },
          {
            path: ROUTE_PATHS.TRAINER_ONBOARDING_VERIFY_WHATSAPP,
            loader: requireOnboardingStep(1),
            lazy: () =>
              import("@/app/trainer-onboarding/pages/VerifyWhatsApp").then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: ROUTE_PATHS.TRAINER_ONBOARDING_RESUME_UPLOAD,
            loader: requireOnboardingStep(2),
            lazy: () =>
              import("@/app/trainer-onboarding/pages/ResumeUpload").then((m) => ({
                Component: m.default,
              })),
          },
          {
            path: ROUTE_PATHS.TRAINER_ONBOARDING_PROFILE_DETAILS,
            loader: requireOnboardingStep(3),
            lazy: () =>
              import("@/app/trainer-onboarding/pages/profile-details/ProfileDetails").then((m) => ({
                Component: m.default,
              })),
          },
          {
            // Step 4 "Teaching": skills, audiences, languages, kinds of training, streams, signature line.
            path: ROUTE_PATHS.TRAINER_ONBOARDING_TEACHING,
            loader: requireOnboardingStep(4),
            lazy: () =>
              import("@/app/trainer-onboarding/pages/teaching/TeachingPage").then((m) => ({
                Component: m.default,
              })),
          },
        ],
      },
      {
        path: ROUTE_PATHS.UNAUTHORIZED,
        lazy: () =>
          import("@/app/shared/pages/unauthorized.page").then((m) => ({
            Component: m.default,
          })),
      },
      {
        path: "*",
        lazy: () =>
          import("@/app/shared/pages/not-found.page").then((m) => ({
            Component: m.default,
          })),
      },
    ],
  },
]);
