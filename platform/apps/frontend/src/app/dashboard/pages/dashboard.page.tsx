import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@trainerr/ui";
import { useMe } from "@/api/auth/me.queries";

// Placeholder home for every admin role. Trainer management lands next.
export default function DashboardPage() {
  const { data: me, isPending, isError } = useMe();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <Card>
        <CardHeader>
          <CardTitle>Your account</CardTitle>
          <CardDescription>Loaded from GET /auth/me</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending && <p className="text-muted-foreground text-sm">Loading…</p>}
          {isError && <p className="text-destructive text-sm">Couldn't load your account.</p>}
          {me && (
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Name</dt>
              <dd>{me.name}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd>{me.email}</dd>
              <dt className="text-muted-foreground">WhatsApp</dt>
              <dd>{me.whatsappNumber ?? "-"}</dd>
              <dt className="text-muted-foreground">Role</dt>
              <dd>{me.role}</dd>
            </dl>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
