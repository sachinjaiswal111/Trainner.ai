import { ONBOARDING_FIRST_STEP, ONBOARDING_STEP_COUNT } from "@trainerr/types";
import { ROUTE_PATHS } from "@/routes/route-paths";

// Single source of truth for the trainer onboarding flow (order = progress-bar order).
// `step` matches users.onboarding_step (1..ONBOARDING_STEP_COUNT).
// To build a step: give it a `path` (route-paths.ts) and add its child route in router.tsx.
export interface OnboardingStep {
  step: number;
  id: string;
  label: string;
  path?: string; // undefined = not built yet (shown in the progress bar, not navigable)
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { step: 1, id: "verify", label: "Verify", path: ROUTE_PATHS.TRAINER_ONBOARDING_VERIFY_WHATSAPP },
  { step: 2, id: "resume", label: "Your resume", path: ROUTE_PATHS.TRAINER_ONBOARDING_RESUME_UPLOAD },
  { step: 3, id: "profile-details", label: "Profile details", path: ROUTE_PATHS.TRAINER_ONBOARDING_PROFILE_DETAILS },
  { step: 4, id: "teaching", label: "Teaching", path: ROUTE_PATHS.TRAINER_ONBOARDING_TEACHING }, // dummy page for now
  { step: 5, id: "availability", label: "Availability" },
  { step: 6, id: "proof", label: "Proof" },
  { step: 7, id: "preview", label: "Preview" },
];

if (ONBOARDING_STEPS.length !== ONBOARDING_STEP_COUNT) {
  throw new Error("ONBOARDING_STEPS must list every onboarding step");
}

// GET /user/auth/me `onboardingStep`: 1..ONBOARDING_STEP_COUNT = step to resume, beyond it = finished.
export function isOnboardingComplete(onboardingStep: number): boolean {
  return onboardingStep > ONBOARDING_STEP_COUNT;
}

export function stepForPath(pathname: string): OnboardingStep | undefined {
  return ONBOARDING_STEPS.find((s) => s.path === pathname);
}

// Path of the furthest BUILT step at or before `step` (falls back to step 1).
export function onboardingStepPath(step: number): string {
  const built = ONBOARDING_STEPS.filter((s) => s.path && s.step <= step).at(-1);
  return built?.path ?? ROUTE_PATHS.TRAINER_ONBOARDING_VERIFY_WHATSAPP;
}

export function nextOnboardingStepPath(step: number): string | undefined {
  return ONBOARDING_STEPS.find((s) => s.step === step + 1)?.path;
}

export function previousOnboardingStepPath(step: number): string | undefined {
  return step > ONBOARDING_FIRST_STEP ? onboardingStepPath(step - 1) : undefined;
}
