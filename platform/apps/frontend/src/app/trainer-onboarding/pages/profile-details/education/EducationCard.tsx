import { useState } from "react";
import type { Education } from "@trainerr/types";
import { Button, IconAward, IconEdit, IconFileText, IconGraduationCap, IconLoader, IconTrash, toast } from "@trainerr/ui";
import { useDeleteEducation, useMakeHighestEducation } from "@/api/trainer-onboarding/education.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { formatGrade, formatYears } from "./education.form";

interface EducationCardProps {
  item: Education;
  onEdit: () => void;
  // Another entry is being added/edited - actions are paused.
  locked?: boolean;
  // The only entry can't be removed (at least one degree is required).
  onlyEntry?: boolean;
}

// One saved degree: "Degree, field" (+ specialization), institution, years + grade, the
// certificate (name = download link), a "Highest" badge on the first; Remove / Make highest / Edit.
export function EducationCard({ item, onEdit, locked, onlyEntry }: EducationCardProps) {
  const remove = useDeleteEducation();
  const makeHighest = useMakeHighestEducation();
  const [confirming, setConfirming] = useState(false);
  const grade = formatGrade(item);

  const onRemove = async () => {
    try {
      await remove.mutateAsync(item.id);
      toast.success("Education removed");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not remove - please try again."));
      setConfirming(false);
    }
  };

  const onMakeHighest = async () => {
    try {
      await makeHighest.mutateAsync(item.id);
      toast.success("Marked as your highest degree");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not update - please try again."));
    }
  };

  return (
    <article className="rounded-xl border border-outline/40 bg-white p-4 sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-low text-brand sm:size-11">
          <IconGraduationCap className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-base font-semibold break-words text-ink">
              {item.degreeType.name}, {item.fieldOfStudy}
            </h4>
            {item.isHighest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                <IconAward className="size-3.5" /> Highest
              </span>
            )}
          </div>
          {item.specialization && <p className="mt-0.5 text-sm break-words text-ink-soft">Specialization: {item.specialization}</p>}
          <p className="mt-0.5 text-sm break-words text-ink-soft">{item.institution}</p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
            <span>{formatYears(item)}</span>
            {grade && <span>{grade}</span>}
          </p>
          <a
            href={item.proof.downloadUrl}
            title={`Download ${item.proof.name}`}
            className="mt-2 inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-brand hover:underline"
          >
            <IconFileText className="size-3.5 shrink-0" />
            <span className="truncate">Certificate: {item.proof.name}</span>
          </a>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-outline/30 pt-3">
        {confirming ? (
          <>
            <span className="mr-auto text-sm text-ink">Remove this degree?</span>
            <Button type="button" variant="ghost" size="sm" disabled={remove.isPending} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={remove.isPending}
              onClick={onRemove}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {remove.isPending ? <IconLoader className="animate-spin" /> : <IconTrash />}
              Remove
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={locked || onlyEntry}
              title={onlyEntry ? "Add another degree before removing this one" : undefined}
              onClick={() => setConfirming(true)}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <IconTrash /> Remove
            </Button>
            {!item.isHighest && (
              <Button type="button" variant="ghost" size="sm" disabled={locked || makeHighest.isPending} onClick={onMakeHighest}>
                {makeHighest.isPending ? <IconLoader className="animate-spin" /> : <IconAward />} Mark as highest
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={locked}
              onClick={onEdit}
              className="border-outline/70 bg-white text-ink shadow-none hover:border-brand/60 hover:bg-white hover:text-brand"
            >
              <IconEdit /> Edit
            </Button>
          </>
        )}
      </div>
    </article>
  );
}
