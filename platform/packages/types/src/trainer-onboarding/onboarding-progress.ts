// users.onboarding_step is the ONLY stored progress field (1..8, CHECK
// chk_users_onboarding_step): 1..ONBOARDING_STEP_COUNT = the step to resume,
// ONBOARDING_COMPLETED_STEP = every step done. Every user starts at 1.
export const ONBOARDING_FIRST_STEP = 1;
export const ONBOARDING_STEP_COUNT = 7;
export const ONBOARDING_COMPLETED_STEP = ONBOARDING_STEP_COUNT + 1;

export function isOnboardingCompleted(onboardingStep: number): boolean {
  return onboardingStep >= ONBOARDING_COMPLETED_STEP;
}
