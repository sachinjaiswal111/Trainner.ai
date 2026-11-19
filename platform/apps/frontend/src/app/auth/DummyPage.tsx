import { LogoutButton } from "@/components/logout-button";

// Stand-in for pages not built yet: the trainer home (onboarding finished,
// /user/auth/me onboardingStep > 7) and onboarding step 4 "Teaching" (`embedded` = inside the
// onboarding layout, which already has the header + log out).
export default function DummyPage({ embedded = false }: { embedded?: boolean }) {
  if (embedded) {
    return (
      <div className="max-w-2xl rounded-2xl border border-outline/30 bg-white p-6 shadow-premium">
        <h1 className="text-2xl font-semibold text-ink">Dummy page</h1>
        <p className="mt-2 text-sm text-ink-soft">Your details are saved. The next step is coming soon.</p>
      </div>
    );
  }
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dummy page</h1>
        <LogoutButton />
      </div>
      <p className="text-sm text-ink-soft">Your trainer onboarding is complete.</p>
    </main>
  );
}
