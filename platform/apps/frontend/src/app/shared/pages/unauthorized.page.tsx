import { Link } from "react-router-dom";
import { Button } from "@trainerr/ui";
import { ROUTE_PATHS } from "@/routes/route-paths";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold">You don't have access to this page</h1>
      <Button asChild variant="outline">
        <Link to={ROUTE_PATHS.ROOT}>Go home</Link>
      </Button>
    </div>
  );
}
