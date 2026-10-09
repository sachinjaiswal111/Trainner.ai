import { Outlet } from "react-router-dom";
import { OnboardingHeader } from "./components/OnboardingHeader";
import { OnboardingProgress } from "./components/OnboardingProgress";

// Trainer onboarding layout: sticky header + progress stay put, the current step
// (a child route, see ONBOARDING_STEPS) renders below.
export default function OnboardingLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <OnboardingHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-5 sm:py-8">
        <OnboardingProgress />
        <Outlet />
      </main>
    </div>
  );
}
