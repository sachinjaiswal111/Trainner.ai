import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ACHIEVEMENT_DESCRIPTION_MAX_LENGTH, type Achievement } from "@trainerr/types";
import { Button, IconCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useCreateAchievement, useUpdateAchievement } from "@/api/trainer-onboarding/achievement.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, TEXTAREA } from "../../../components/onboarding.styles";
import { ProofField } from "../ProofField";
import { achievementFormSchema, achievementFormValues, toSaveAchievementDto, type AchievementFormValues } from "./achievement.form";

interface AchievementFormProps {
  // Editing this entry; omitted = adding a new one.
  item?: Achievement;
  // Saved or cancelled - the section closes the form.
  onDone: () => void;
}

// Inline add / edit form. Saving is ONE call (POST or PUT) and closes the form; the list reloads.
export function AchievementForm({ item, onDone }: AchievementFormProps) {
  const create = useCreateAchievement();
  const update = useUpdateAchievement();
  const busy = create.isPending || update.isPending;
  const prefix = `achievement-${item?.id ?? "new"}`;

  const { register, control, handleSubmit, setValue, formState } = useForm<AchievementFormValues>({
    resolver: zodResolver(achievementFormSchema),
    defaultValues: achievementFormValues(item),
    mode: "onTouched",
  });
  const errors = formState.errors;
  const description = useWatch({ control, name: "description" }) ?? "";

  const onSubmit = handleSubmit(async (values) => {
    const dto = toSaveAchievementDto(values);
    try {
      if (item) await update.mutateAsync({ id: item.id, dto, proof: values.proof });
      else await create.mutateAsync({ dto, proof: values.proof });
      toast.success(item ? "Achievement updated" : "Achievement added");
      onDone();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={item ? "Edit achievement" : "Add achievement"}
      className="rounded-xl border border-brand/40 bg-white p-4 ring-4 ring-brand/5 sm:p-5"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{item ? "Edit achievement" : "Add achievement"}</h3>

      <fieldset disabled={busy} className="space-y-4">
        <FormField htmlFor={`${prefix}-title`} label="Achievement" error={errors.title?.message}>
          <Input
            id={`${prefix}-title`}
            placeholder="e.g. Best Trainer Award 2024"
            aria-invalid={!!errors.title}
            className={INPUT}
            {...register("title")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-by`} label="Awarded by" error={errors.awardedBy?.message}>
            <Input
              id={`${prefix}-by`}
              placeholder="e.g. NASSCOM, Dean's Office"
              aria-invalid={!!errors.awardedBy}
              className={INPUT}
              {...register("awardedBy")}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-year`} label="Year" optional error={errors.year?.message}>
            <Input
              id={`${prefix}-year`}
              inputMode="numeric"
              maxLength={4}
              placeholder="YYYY"
              aria-invalid={!!errors.year}
              className={INPUT}
              {...register("year")}
            />
          </FormField>
        </div>

        <FormField
          htmlFor={`${prefix}-details`}
          label="Details"
          optional
          error={errors.description?.message}
          counter={`${description.length}/${ACHIEVEMENT_DESCRIPTION_MAX_LENGTH}`}
        >
          <textarea
            id={`${prefix}-details`}
            rows={3}
            maxLength={ACHIEVEMENT_DESCRIPTION_MAX_LENGTH}
            placeholder="What was it for?"
            aria-invalid={!!errors.description}
            className={cn(TEXTAREA, "min-h-20")}
            {...register("description")}
          />
        </FormField>

        <Controller
          control={control}
          name="proof"
          render={({ field }) => (
            <ProofField
              id={`${prefix}-proof`}
              optional
              help="Upload the award certificate, a letter or a photo — anything that shows it."
              value={field.value}
              onChange={field.onChange}
              saved={item?.proof}
              onSavedRemovedChange={(removed) => setValue("removeProof", removed)}
              busy={busy}
              error={errors.proof?.message}
            />
          )}
        />
      </fieldset>

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" className={cn(BTN_SECONDARY, "h-10")} disabled={busy} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className={cn(BTN_PRIMARY, "h-10")} disabled={busy}>
          {busy ? <IconLoader className="animate-spin" /> : <IconCheck />}
          {item ? "Save" : "Add"}
        </Button>
      </div>
    </form>
  );
}
