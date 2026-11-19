import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { TRAINING_TOTAL_MAX, type TrainingStats } from "@trainerr/types";
import { Button, IconCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useSaveTrainingStats } from "@/api/trainer-onboarding/training-experience.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { BTN_PRIMARY, INPUT } from "../../../components/onboarding.styles";

// Empty = not given; else a whole number 1..TRAINING_TOTAL_MAX (the API's rule).
const total = (message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1), message)
    .refine((v) => v === "" || Number(v) <= TRAINING_TOTAL_MAX, `That's more than ${TRAINING_TOTAL_MAX.toLocaleString("en-IN")}`);

const schema = z.object({
  totalSessionsDelivered: total("Enter a whole number of sessions"),
  totalStudentsTrained: total("Enter a whole number of students"),
});
type Values = z.infer<typeof schema>;

const toValues = (s: TrainingStats): Values => ({
  totalSessionsDelivered: s.totalSessionsDelivered?.toString() ?? "",
  totalStudentsTrained: s.totalStudentsTrained?.toString() ?? "",
});
const toNumber = (v: string) => (v.trim() === "" ? null : Number(v));

interface TrainingStatsFormProps {
  saved: TrainingStats;
  // Tells the page about unsaved changes (Continue asks to save first).
  onDirtyChange: (dirty: boolean) => void;
}

// The self-declared totals under the training list (trainer_stats). Own Save button, shown
// only while something changed; the form resets to what the server stored.
export function TrainingStatsForm({ saved, onDirtyChange }: TrainingStatsFormProps) {
  const save = useSaveTrainingStats();
  const { register, handleSubmit, reset, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(saved),
    mode: "onTouched",
  });
  const { errors, isDirty } = formState;

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  const onSubmit = handleSubmit(async (v) => {
    try {
      const data = await save.mutateAsync({
        totalSessionsDelivered: toNumber(v.totalSessionsDelivered),
        totalStudentsTrained: toNumber(v.totalStudentsTrained),
      });
      reset(toValues(data));
      toast.success("Totals saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Training totals" className="border-t border-outline/30 pt-4">
      <fieldset disabled={save.isPending} className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="training-total-sessions" label="Sessions delivered in total" optional error={errors.totalSessionsDelivered?.message}>
          <Input
            id="training-total-sessions"
            inputMode="numeric"
            placeholder="Rough number is fine"
            aria-invalid={!!errors.totalSessionsDelivered}
            className={INPUT}
            {...register("totalSessionsDelivered")}
          />
        </FormField>
        <FormField htmlFor="training-total-students" label="Students trained in total" optional error={errors.totalStudentsTrained?.message}>
          <Input
            id="training-total-students"
            inputMode="numeric"
            placeholder="Rough number is fine"
            aria-invalid={!!errors.totalStudentsTrained}
            className={INPUT}
            {...register("totalStudentsTrained")}
          />
        </FormField>
      </fieldset>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-soft">Self-declared — shown as “200+ sessions”. Our team may check these with you.</p>
        {isDirty && (
          <Button type="submit" className={cn(BTN_PRIMARY, "h-10")} disabled={save.isPending}>
            {save.isPending ? <IconLoader className="animate-spin" /> : <IconCheck />}
            Save totals
          </Button>
        )}
      </div>
    </form>
  );
}
