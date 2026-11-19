import { useEffect, useState } from "react";
import { Button, IconBriefcase, IconLoader, IconPlus, IconRefresh } from "@trainerr/ui";
import { useWorkExperiences } from "@/api/trainer-onboarding/work-experience.queries";
import { CollapsibleCard } from "../../../components/CollapsibleCard";
import { BTN_SECONDARY } from "../../../components/onboarding.styles";
import { WorkExperienceCard } from "./WorkExperienceCard";
import { WorkExperienceForm } from "./WorkExperienceForm";

interface WorkExperienceSectionProps {
  // Tells the page whether a form is open (Continue asks to finish it first).
  onDirtyChange: (open: boolean) => void;
}

// "Work experience" of the profile details step: a list the trainer adds to / edits /
// removes from, each change saved on its own. Owns its state: the list (query) + which
// entry's form is open ("new", an id, or none - one at a time).
export function WorkExperienceSection({ onDirtyChange }: WorkExperienceSectionProps) {
  const { data: items, isPending, isError, refetch } = useWorkExperiences();
  const [editing, setEditing] = useState<"new" | number | null>(null);

  useEffect(() => onDirtyChange(editing !== null), [editing, onDirtyChange]);

  const close = () => setEditing(null);

  return (
    <CollapsibleCard
      icon={IconBriefcase}
      title="Work experience"
      subtitle="Jobs, freelance work or teaching roles. Any amount of experience counts — add a proof with each one."
      count={items?.length}
      defaultOpen
    >
      {isPending ? (
        <p className="flex items-center gap-2 py-4 text-sm text-ink-soft">
          <IconLoader className="size-4 animate-spin" /> Loading your experience…
        </p>
      ) : isError ? (
        <div className="flex flex-wrap items-center gap-3 py-2">
          <p className="text-sm text-destructive">Couldn't load your experience.</p>
          <Button type="button" variant="outline" className={BTN_SECONDARY} onClick={() => void refetch()}>
            <IconRefresh /> Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) =>
            editing === item.id ? (
              <WorkExperienceForm key={item.id} item={item} onDone={close} />
            ) : (
              <WorkExperienceCard key={item.id} item={item} locked={editing !== null} onEdit={() => setEditing(item.id)} />
            ),
          )}

          {editing === "new" ? (
            <WorkExperienceForm onDone={close} />
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-outline/70 px-4 py-8 text-center">
              <IconBriefcase className="size-7 text-ink-soft" />
              <p className="mt-2 text-sm font-semibold text-ink">No experience added yet</p>
              <p className="mt-1 max-w-sm text-xs text-ink-soft">
                Add a job, freelance work or a teaching role. Any amount of experience counts.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing("new")}
                className="mt-4 border-outline/70 bg-white text-ink shadow-none hover:border-brand/60 hover:bg-white hover:text-brand"
              >
                <IconPlus /> Add experience
              </Button>
            </div>
          ) : (
            <button
              type="button"
              disabled={editing !== null}
              onClick={() => setEditing("new")}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-outline/70 py-3 text-sm font-semibold text-brand transition hover:border-brand/60 hover:bg-brand/5 focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconPlus className="size-4" /> Add experience
            </button>
          )}
        </div>
      )}
    </CollapsibleCard>
  );
}
