import type { AdminOtpPurpose } from "@trainerr/enums";

export const ROUTE_PATHS = {
  ROOT: "/",
  LOGIN: "/login",
  SET_PASSWORD: "/set-password",
  setPassword: (params: { purpose: AdminOtpPurpose; phone?: string }) =>
    `/set-password?${new URLSearchParams({ purpose: params.purpose, ...(params.phone ? { phone: params.phone } : {}) })}`,
  DASHBOARD: "/dashboard",
  UNAUTHORIZED: "/unauthorized",
  // Trainer onboarding (public, separate from admin auth).
  TRAINER_VERIFY_WHATSAPP: "/trainer/verify-whatsapp",
  TRAINER_ONBOARDING: "/trainer/onboarding", // placeholder for the next step
} as const;
