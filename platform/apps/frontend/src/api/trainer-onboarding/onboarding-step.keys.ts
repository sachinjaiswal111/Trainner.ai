// One cache entry per onboarding step's saved data (each step loads/saves only its own).
// Session-scoped: endSession clears the whole cache, so another trainer never sees it.
export const onboardingStepKey = (step: "resume" | "basic-info" | "work-experiences" | "training-experiences" | "training-stats" | "educations" | "certifications" | "achievements" | "compensation" | "teaching") => ["trainer-onboarding", "steps", step] as const;
