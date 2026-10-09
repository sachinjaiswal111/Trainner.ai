import { useLocation, useNavigate } from "react-router-dom";
import { ONBOARDING_FIRST_STEP } from "@trainerr/types";
import { IconCheck, cn } from "@trainerr/ui";
import { useMe } from "@/api/auth/me.queries";
import { ONBOARDING_STEPS, stepForPath } from "../onboarding-steps";

// Stepper: numbered circles + connectors from md up (only the active step is labelled),
// compact "Step x of n" bar below md. Reached steps are clickable.
export function OnboardingProgress() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: me } = useMe();

  const current = stepForPath(pathname)?.step ?? ONBOARDING_FIRST_STEP;
  const reachable = me?.onboardingStep ?? ONBOARDING_FIRST_STEP;
  const total = ONBOARDING_STEPS.length;
  const currentLabel = ONBOARDING_STEPS.find((s) => s.step === current)?.label;

  return (
    <nav aria-label="Onboarding progress" className="mb-6 sm:mb-8">
      <ol className="hidden items-center md:flex">
        {ONBOARDING_STEPS.map((s, i) => {
          const active = s.step === current;
          const done = s.step < current;
          const canVisit = !active && !!s.path && s.step <= reachable;
          const isLast = i === total - 1;
          return (
            <li key={s.id} className={cn("flex items-center", !isLast && "flex-1")}>
              <button
                type="button"
                title={s.label}
                disabled={!canVisit}
                aria-current={active ? "step" : undefined}
                onClick={() => s.path && navigate(s.path)}
                className="flex items-center gap-2 rounded-lg p-1 text-sm whitespace-nowrap enabled:hover:text-brand disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition",
                    active && "bg-brand text-white ring-4 ring-brand/15",
                    done && "bg-brand-soft text-brand-deep",
                    !active && !done && "bg-surface-container text-ink-soft",
                  )}
                >
                  {done ? <IconCheck className="size-4" /> : s.step}
                </span>
                <span className={active ? "font-semibold text-ink" : "sr-only"}>{s.label}</span>
              </button>
              {!isLast && <span className={cn("mx-2 h-px flex-1", done ? "bg-brand/40" : "bg-outline/60")} />}
            </li>
          );
        })}
      </ol>

      <div className="md:hidden">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-ink">{currentLabel}</span>
          <span className="text-ink-soft">
            Step {current} of {total}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container"
        >
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(current / total) * 100}%` }} />
        </div>
      </div>
    </nav>
  );
}
