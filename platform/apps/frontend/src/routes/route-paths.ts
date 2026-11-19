export const ROUTE_PATHS = {
  ROOT: "/", // landing (signed out only)
  LOGIN: "/login",
  ADMIN_LOGIN: "/admin-login",
  DASHBOARD: "/dashboard", // admin home
  HOME: "/home", // buyer home
  UNAUTHORIZED: "/unauthorized",
  // Trainer onboarding (step 1 is public; signing in happens there).
  TRAINER_VERIFY_WHATSAPP: "/trainer/verify-whatsapp",
  TRAINER_ONBOARDING: "/trainer/onboarding", // layout; steps below (see onboarding-steps.ts)
  TRAINER_ONBOARDING_VERIFY_WHATSAPP: "/trainer/onboarding/verify-whatsapp",
  TRAINER_ONBOARDING_RESUME_UPLOAD: "/trainer/onboarding/resume-upload",
  TRAINER_ONBOARDING_PROFILE_DETAILS: "/trainer/onboarding/profile-details", // step 3
  TRAINER_ONBOARDING_TEACHING: "/trainer/onboarding/teaching", // step 4 (dummy page until it is designed)
  TRAINER_HOME: "/trainer/home", // trainer home once onboarding is finished (dummy page for now)
} as const;
