import { Button, IconLoader, IconRefresh } from "@trainerr/ui";
import { useCompensation } from "@/api/trainer-onboarding/compensation.queries";
import { OnboardingCard } from "../../../components/OnboardingCard";
import { BTN_SECONDARY } from "../../../components/onboarding.styles";
import { CompensationCard } from "./CompensationCard";

interface CompensationSectionProps {
  onDirtyChange: (dirty: boolean) => void;
}

// Loads the saved fee, then mounts the card (so its form starts from it).
export function CompensationSection({ onDirtyChange }: CompensationSectionProps) {
  const { data, isPending, isError, refetch } = useCompensation();

  if (isPending) {
    return (
      <OnboardingCard>
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          <IconLoader className="size-4 animate-spin" /> Loading your fee…
        </p>
      </OnboardingCard>
    );
  }
  if (isError) {
    return (
      <OnboardingCard>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-destructive">Couldn't load your fee.</p>
          <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void refetch()}>
            <IconRefresh /> Try again
          </Button>
        </div>
      </OnboardingCard>
    );
  }
  return <CompensationCard saved={data} onDirtyChange={onDirtyChange} />;
}
