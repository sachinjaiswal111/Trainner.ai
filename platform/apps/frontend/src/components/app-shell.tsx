import { Outlet, useNavigate } from "react-router-dom";
import { Button, IconLogOut } from "@trainerr/ui";
import { useLogout } from "@/api/auth/logout.queries";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { useAuthStore } from "@/stores/auth.store";

// One shared layout for every authenticated page. Add nav items here as
// feature areas (trainers, verification, ...) land.
export function AppShell() {
  const admin = useAuthStore((s) => s.admin);
  const navigate = useNavigate();
  const logout = useLogout();

  const onLogout = () => {
    logout.mutate(undefined, { onSettled: () => navigate(ROUTE_PATHS.LOGIN, { replace: true }) });
  };

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <span className="font-semibold">Trainerr Admin</span>
          <div className="flex items-center gap-3 text-sm">
            {admin && (
              <span className="text-muted-foreground">
                {admin.name} · {admin.role}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={onLogout} disabled={logout.isPending}>
              <IconLogOut /> Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
