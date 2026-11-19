import { useEffect, useState } from "react";
import type { AudienceType } from "@trainerr/enums";
import { Button, IconLoader, IconUsers, cn, toast } from "@trainerr/ui";
import { useSaveTeachingAudiences } from "@/api/trainer-onboarding/trainer-teaching.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_PRIMARY } from "../../components/onboarding.styles";
import { SectionHeader } from "../../components/SectionHeader";
import { AUDIENCE_OPTIONS } from "./teaching.form";

interface AudiencesSectionProps {
  saved: AudienceType[];
  onDirtyChange: (dirty: boolean) => void;
}

// "Who do you train?" - one row per audience type (the server replaces the set on Save).
export function AudiencesSection({ saved, onDirtyChange }: AudiencesSectionProps) {
  const save = useSaveTeachingAudiences();
  const [picked, setPicked] = useState<AudienceType[]>(saved);

  const dirty = picked.length !== saved.length || picked.some((p) => !saved.includes(p));
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const toggle = (value: AudienceType) =>
    setPicked((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]));

  const onSave = async () => {
    try {
      const data = await save.mutateAsync({ audienceTypes: picked });
      setPicked(data);
      toast.success("Audiences saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  };

  return (
    <OnboardingCard>
      <SectionHeader
        icon={IconUsers}
        title="Who do you train?"
        subtitle="Pick all that apply."
        badge={
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            Needed to submit
          </span>
        }
      />
      <div className="flex flex-wrap gap-2">
        {AUDIENCE_OPTIONS.map((option) => {
          const on = picked.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              disabled={save.isPending}
              onClick={() => toggle(option.value)}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none",
                on ? "border-brand bg-brand text-white shadow-premium-sm" : "border-outline/60 bg-white text-ink hover:border-brand/60",
              )}
            >
              {on && <span aria-hidden>✓</span>}
              {option.label}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex justify-end">
        <Button type="button" className={cn(BTN_PRIMARY, "h-10")} disabled={!dirty || save.isPending} onClick={() => void onSave()}>
          {save.isPending && <IconLoader className="animate-spin" />}
          Save audiences
        </Button>
      </div>
    </OnboardingCard>
  );
}
