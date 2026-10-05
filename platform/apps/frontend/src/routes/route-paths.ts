export const ROUTE_PATHS = {
  ROOT: "/",
  LOGIN: "/login",
  ADMIN_LOGIN:"/admin-login",
  DASHBOARD: "/dashboard",
  UNAUTHORIZED: "/unauthorized",
  // Trainer onboarding (public, separate from admin auth).
  TRAINER_VERIFY_WHATSAPP: "/trainer/verify-whatsapp",
  TRAINER_ONBOARDING: "/trainer/onboarding", // placeholder for the next step
} as const;
