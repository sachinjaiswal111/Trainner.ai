import { useNavigate } from "react-router-dom";
import { Button, IconLogOut } from "@trainerr/ui";
import { useLogout } from "@/api/auth/logout.queries";
import { ROUTE_PATHS } from "@/routes/route-paths";

export function LogoutButton({ redirectTo = ROUTE_PATHS.ROOT }: { redirectTo?: string }) {
  const navigate = useNavigate();
  const logout = useLogout();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={logout.isPending}
      onClick={() => logout.mutate(undefined, { onSettled: () => navigate(redirectTo, { replace: true }) })}
    >
      <IconLogOut /> Log out
    </Button>
  );
}
