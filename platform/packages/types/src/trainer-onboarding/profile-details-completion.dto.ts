import type { TeachingRequiredSection } from "./teaching.dto";

// Onboarding step 3 (Profile details) -> "Continue": POST
// /trainer-onboarding/profile-details/complete (no body; the trainer = the session user).
// The server checks the REQUIRED sections (user decision): basic information, at least one work
// experience, at least one education. All OK -> users.onboarding_step moves to 4 (never back)
// and the session cookie is re-issued with it. Otherwise 400 ONBOARDING_INCOMPLETE with one
// item per missing section in `errors` (all of them, not just the first).
// Training experience, certifications, achievements and the fee are optional - not checked.

export const PROFILE_DETAILS_NEXT_STEP = 4;

// "resume" = no trainers row yet (step 2 never saved) - only reachable by skipping the FE flow.
export const PROFILE_DETAILS_REQUIRED_SECTIONS = ["resume", "basic-information", "work-experience", "education"] as const;
export type ProfileDetailsRequiredSection = (typeof PROFILE_DETAILS_REQUIRED_SECTIONS)[number];

// One `errors[]` item of an ONBOARDING_INCOMPLETE failure (step 3 "Continue" or step 4 "Continue").
export interface OnboardingIncompleteItem {
  section: ProfileDetailsRequiredSection | TeachingRequiredSection;
  message: string;
}

// POST /complete success answer.
export interface CompleteProfileDetailsResult {
  onboardingStep: number;
}
