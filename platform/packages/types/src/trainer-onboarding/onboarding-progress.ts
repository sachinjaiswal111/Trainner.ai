import { ONBOARDING_STATUS, type OnboardingStatus } from "@trainerr/enums";

// trainers.current_onboarding_step is the ONLY stored progress field (1..7,
// CHECK chk_trainers_current_onboarding_step). The last completed step is
// derived - never stored - so the two can't disagree.
export const ONBOARDING_FIRST_STEP = 1;
export const ONBOARDING_STEP_COUNT = 7;

export interface OnboardingProgress {
  onboardingStatus: OnboardingStatus;
  currentOnboardingStep: number;
}

// 0 = nothing completed yet. On completion current_onboarding_step stays at the
// last step (7) and onboarding_status = completed marks all 7 steps done.
export function getLastCompletedOnboardingStep({ onboardingStatus, currentOnboardingStep }: OnboardingProgress): number {
  switch (onboardingStatus) {
    case ONBOARDING_STATUS.NOT_STARTED:
      return 0;
    case ONBOARDING_STATUS.IN_PROGRESS:
      return currentOnboardingStep - ONBOARDING_FIRST_STEP;
    case ONBOARDING_STATUS.COMPLETED:
      return ONBOARDING_STEP_COUNT;
    default: {
      const unknownStatus: never = onboardingStatus;
      throw new Error(`Unknown onboarding status: ${String(unknownStatus)}`);
    }
  }
}
