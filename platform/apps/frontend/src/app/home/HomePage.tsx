import { LogoutButton } from "@/components/logout-button";

// Buyer home. PLACEHOLDER until its design lands.
export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Home</h1>
        <LogoutButton />
      </div>
      <p className="text-sm text-ink-soft">Welcome. Buyer home is coming soon.</p>
    </main>
  );
}
