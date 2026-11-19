import { useEffect, useState } from "react";
import { SIGNATURE_SPECIALIZATION_MAX_LENGTH } from "@trainerr/types";
import { Button, IconLoader, IconSparkles, Input, cn, toast } from "@trainerr/ui";
import { useSaveSignatureSpecialization } from "@/api/trainer-onboarding/trainer-teaching.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../components/FormField";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_PRIMARY, INPUT } from "../../components/onboarding.styles";
import { SectionHeader } from "../../components/SectionHeader";

interface SignatureSectionProps {
  saved: string | null;
  onDirtyChange: (dirty: boolean) => void;
}

// "Your signature specialization" - the one thing the trainer is known for, in a sentence (optional).
export function SignatureSection({ saved, onDirtyChange }: SignatureSectionProps) {
  const save = useSaveSignatureSpecialization();
  const [value, setValue] = useState(saved ?? "");

  const trimmed = value.trim();
  const dirty = trimmed !== (saved ?? "");
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const onSave = async () => {
    try {
      const data = await save.mutateAsync({ signatureSpecialization: trimmed });
      setValue(data ?? "");
      toast.success("Specialization saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  };

  return (
    <OnboardingCard>
      <SectionHeader icon={IconSparkles} title="Your signature specialization" subtitle="Optional. The one thing you're known for, in a sentence." />
      <FormField htmlFor="teaching-signature" label="Specialization">
        <Input
          id="teaching-signature"
          maxLength={SIGNATURE_SPECIALIZATION_MAX_LENGTH}
          placeholder="e.g. Taking final-year batches from zero to interview-ready in DSA"
          disabled={save.isPending}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={cn(INPUT)}
        />
      </FormField>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-soft">
          {trimmed.length}/{SIGNATURE_SPECIALIZATION_MAX_LENGTH}
        </span>
        <Button type="button" className={cn(BTN_PRIMARY, "h-10")} disabled={!dirty || save.isPending} onClick={() => void onSave()}>
          {save.isPending && <IconLoader className="animate-spin" />}
          Save specialization
        </Button>
      </div>
    </OnboardingCard>
  );
}
