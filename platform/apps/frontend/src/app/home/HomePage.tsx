import { LogoutButton } from "@/components/logout-button";
import { useMe } from "@/api/auth/me.queries";

// Buyer home. PLACEHOLDER until its design lands.
export default function HomePage() {
  const { data: me } = useMe();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Home</h1>
        <LogoutButton />
      </div>
      <p className="text-sm text-ink-soft">Welcome{me?.name ? `, ${me.name}` : ""}. Buyer home is coming soon.</p>
    </main>
  );
}
