import type { OtpPurpose } from "@trainerr/enums";

export const ROUTE_PATHS = {
  ROOT: "/",
  LOGIN: "/login",
  SET_PASSWORD: "/set-password",
  setPassword: (params: { purpose: OtpPurpose; phone?: string }) =>
    `/set-password?${new URLSearchParams({ purpose: params.purpose, ...(params.phone ? { phone: params.phone } : {}) })}`,
  DASHBOARD: "/dashboard",
  UNAUTHORIZED: "/unauthorized",
} as const;
