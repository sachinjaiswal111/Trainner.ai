import { Outlet } from "react-router-dom";
import { useMe } from "@/api/auth/me.queries";
import { LogoutButton } from "@/components/logout-button";
import { ROUTE_PATHS } from "@/routes/route-paths";

// One shared layout for every authenticated admin page. Add nav items here as
// feature areas (trainers, verification, ...) land.
export function AppShell() {
  const { data: me } = useMe();

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <span className="font-semibold">Trainerr Admin</span>
          <div className="flex items-center gap-3 text-sm">
            {me && (
              <span className="text-muted-foreground">
                {me.email ?? me.whatsappNumber} · {me.role}
              </span>
            )}
            <LogoutButton redirectTo={ROUTE_PATHS.ADMIN_LOGIN} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
