import { useEffect, useState } from "react";
import { Button, IconLoader, IconPlus, IconPresentation, IconRefresh } from "@trainerr/ui";
import { useTrainingExperiences, useTrainingStats } from "@/api/trainer-onboarding/training-experience.queries";
import { CollapsibleCard } from "../../../components/CollapsibleCard";
import { BTN_SECONDARY } from "../../../components/onboarding.styles";
import { TrainingExperienceCard } from "./TrainingExperienceCard";
import { TrainingExperienceForm } from "./TrainingExperienceForm";
import { TrainingStatsForm } from "./TrainingStatsForm";

interface TrainingExperienceSectionProps {
  // Tells the page whether an entry form is open or the totals have unsaved changes.
  onDirtyChange: (dirty: boolean) => void;
}

// "Training experience" of the profile details step: a list (each change saved on its own,
// one form open at a time) + the self-declared totals with their own Save.
export function TrainingExperienceSection({ onDirtyChange }: TrainingExperienceSectionProps) {
  const { data: items, isPending, isError, refetch } = useTrainingExperiences();
  const stats = useTrainingStats();
  const [editing, setEditing] = useState<"new" | number | null>(null);
  const [statsDirty, setStatsDirty] = useState(false);

  useEffect(() => onDirtyChange(editing !== null || statsDirty), [editing, statsDirty, onDirtyChange]);

  const close = () => setEditing(null);

  return (
    <CollapsibleCard
      icon={IconPresentation}
      title="Training experience"
      subtitle="Colleges and companies where you've delivered training — add a proof with each one."
      count={items?.length}
      defaultOpen
    >
      {isPending ? (
        <p className="flex items-center gap-2 py-4 text-sm text-ink-soft">
          <IconLoader className="size-4 animate-spin" /> Loading your trainings…
        </p>
      ) : isError ? (
        <div className="flex flex-wrap items-center gap-3 py-2">
          <p className="text-sm text-destructive">Couldn't load your trainings.</p>
          <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void refetch()}>
            <IconRefresh /> Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) =>
            editing === item.id ? (
              <TrainingExperienceForm key={item.id} item={item} onDone={close} />
            ) : (
              <TrainingExperienceCard key={item.id} item={item} locked={editing !== null} onEdit={() => setEditing(item.id)} />
            ),
          )}

          {editing === "new" ? (
            <TrainingExperienceForm onDone={close} />
          ) : (
            <button
              type="button"
              disabled={editing !== null}
              onClick={() => setEditing("new")}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-outline/70 py-3 text-sm font-semibold text-brand transition hover:border-brand/60 hover:bg-brand/5 focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconPlus className="size-4" /> Add a place you trained
            </button>
          )}
        </div>
      )}

      <div className="mt-4">
        {stats.isPending ? (
          <p className="flex items-center gap-2 text-sm text-ink-soft">
            <IconLoader className="size-4 animate-spin" /> Loading your totals…
          </p>
        ) : stats.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-destructive">Couldn't load your totals.</p>
            <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void stats.refetch()}>
              <IconRefresh /> Try again
            </Button>
          </div>
        ) : (
          // Mounted once the saved totals are in, so the form starts from them.
          <TrainingStatsForm saved={stats.data} onDirtyChange={setStatsDirty} />
        )}
      </div>
    </CollapsibleCard>
  );
}
