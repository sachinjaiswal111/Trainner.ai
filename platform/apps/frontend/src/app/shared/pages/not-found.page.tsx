import { Link } from "react-router-dom";
import { Button } from "@trainerr/ui";
import { ROUTE_PATHS } from "@/routes/route-paths";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Button asChild variant="outline">
        <Link to={ROUTE_PATHS.ROOT}>Go home</Link>
      </Button>
    </div>
  );
}
