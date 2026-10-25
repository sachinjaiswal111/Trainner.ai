import { Link } from "react-router-dom";
import { Button, IconBookmark, IconCloudCheck, cn, toast } from "@trainerr/ui";
import { USER_ROLE } from "@trainerr/permissions";
import { useMe } from "@/api/auth/me.queries";
import { LogoutButton } from "@/components/logout-button";
import { homePathFor } from "@/routes/guards";
import { ROUTE_PATHS } from "@/routes/route-paths";

// Onboarding header: brand + (once signed in as a trainer) save state, "Save & finish later", log out.
export function OnboardingHeader() {
  const { data: me } = useMe();
  const signedIn = me?.role === USER_ROLE.TRAINER;

  return (
    <header className="sticky top-0 z-30 border-b border-outline/40 bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:gap-4 sm:px-5">
        {/* Signed in -> that user's home (homePathFor); signed out -> landing. */}
        <Link to={me ? homePathFor(me) : ROUTE_PATHS.ROOT} aria-label="Trainerrs.ai home" className="flex shrink-0 items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-deep font-extrabold text-white">T</span>
          <span className="hidden text-lg font-extrabold tracking-tight text-ink sm:block">
            Trainerrs<span className="text-brand-deep">.ai</span>
          </span>
          <span className="ml-1 rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
            For trainers
          </span>
        </Link>

        {signedIn && (
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1 text-xs text-ink-soft sm:flex" aria-live="polite">
              <IconCloudCheck className="size-4" /> Progress saved
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                "h-9 rounded-lg border-outline/70 bg-white px-3 text-xs font-semibold text-ink shadow-none",
                "hover:border-brand/60 hover:bg-white hover:text-brand",
              )}
              onClick={() =>
                toast.success("Saved. Verify the same WhatsApp number to pick up where you left off.")
              }
            >
              <IconBookmark />
              <span className="hidden sm:inline">Save &amp; finish later</span>
              <span className="sm:hidden">Save</span>
            </Button>
            <LogoutButton />
          </div>
        )}
      </div>
    </header>
  );
}
