// One cache entry per onboarding step's saved data (each step loads/saves only its own).
// Session-scoped: endSession clears the whole cache, so another trainer never sees it.
export const onboardingStepKey = (step: "verify" | "resume") => ["trainer-onboarding", "steps", step] as const;
