import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  SKILLS_PER_ENTRY_MAX,
  TRAINING_DESCRIPTION_MAX_LENGTH,
  TRAINING_PLACES,
  TRAINING_PLACE_LABEL,
  currentMonth,
  type TrainingExperience,
} from "@trainerr/types";
import { Button, IconBriefcase, IconCheck, IconGraduationCap, IconLoader, Input, cn, toast } from "@trainerr/ui";
import {
  useCreateTrainingExperience,
  useDeliveryModes,
  useUpdateTrainingExperience,
} from "@/api/trainer-onboarding/training-experience.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { LookupCombobox } from "../../../components/LookupCombobox";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, TEXTAREA } from "../../../components/onboarding.styles";
import { OptionSelect } from "../../../components/OptionSelect";
import { SkillsPicker } from "../../../components/SkillsPicker";
import { ProofField } from "../ProofField";
import {
  modeLabel,
  toSaveTrainingExperienceDto,
  trainingExperienceFormSchema,
  trainingExperienceFormValues,
  type TrainingExperienceFormValues,
} from "./training-experience.form";

interface TrainingExperienceFormProps {
  // Editing this entry; omitted = adding a new one.
  item?: TrainingExperience;
  // Saved or cancelled - the section closes the form.
  onDone: () => void;
}

// Inline add / edit form. Saving is ONE call (POST or PUT) and closes the form; the list reloads.
export function TrainingExperienceForm({ item, onDone }: TrainingExperienceFormProps) {
  const create = useCreateTrainingExperience();
  const update = useUpdateTrainingExperience();
  const modes = useDeliveryModes();
  const busy = create.isPending || update.isPending;
  const prefix = `training-${item?.id ?? "new"}`;

  const { register, control, handleSubmit, setValue, clearErrors, formState } = useForm<TrainingExperienceFormValues>({
    resolver: zodResolver(trainingExperienceFormSchema(!!item?.proof)),
    defaultValues: trainingExperienceFormValues(item),
    mode: "onTouched",
  });
  const errors = formState.errors;
  const [place, isOngoing, description = ""] = useWatch({ control, name: ["place", "isOngoing", "description"] });

  const onSubmit = handleSubmit(async (values) => {
    const dto = toSaveTrainingExperienceDto(values);
    try {
      if (item) await update.mutateAsync({ id: item.id, dto, proof: values.proof });
      else await create.mutateAsync({ dto, proof: values.proof! });
      toast.success(item ? "Training updated" : "Training added");
      onDone();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={item ? "Edit training" : "Add a place you trained"}
      className="rounded-xl border border-brand/40 bg-white p-4 ring-4 ring-brand/5 sm:p-5"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{item ? "Edit training" : "Add a place you trained"}</h3>

      <fieldset disabled={busy} className="space-y-4">
        <div role="radiogroup" aria-label="Where did you deliver it?">
          <p className="mb-1.5 text-sm font-medium text-ink">Where did you deliver it?</p>
          <div className="flex flex-wrap gap-2">
            {TRAINING_PLACES.map((p) => (
              <label
                key={p}
                className={cn(
                  "cursor-pointer rounded-full border px-4 py-2 text-sm transition has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-brand/25",
                  place === p ? "border-brand bg-brand/5 font-semibold text-brand" : "border-outline/70 bg-white text-ink hover:border-brand/60",
                )}
              >
                <input
                  type="radio"
                  value={p}
                  className="sr-only"
                  {...register("place", {
                    // A name from the other list doesn't belong here - choose again.
                    onChange: () => setValue("organisation", ""),
                  })}
                />
                {TRAINING_PLACE_LABEL[p]}
              </label>
            ))}
          </div>
        </div>

        <FormField
          htmlFor={`${prefix}-organisation`}
          label={place === "company" ? "Company" : "College or institute"}
          error={errors.organisation?.message}
        >
          <Controller
            control={control}
            name="organisation"
            render={({ field }) => (
              <LookupCombobox
                // A different list per place - remount so the search starts fresh.
                key={place}
                id={`${prefix}-organisation`}
                kind={place === "company" ? "companies" : "institutions"}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder={place === "company" ? "Search company — e.g. Infosys" : "Search institution — e.g. K.R. Mangalam"}
                icon={place === "company" ? IconBriefcase : IconGraduationCap}
                invalid={!!errors.organisation}
                disabled={busy}
              />
            )}
          />
        </FormField>

        <FormField htmlFor={`${prefix}-title`} label="What was the training?" error={errors.title?.message}>
          <Input
            id={`${prefix}-title`}
            placeholder="e.g. Python for beginners, Data Structures bootcamp"
            aria-invalid={!!errors.title}
            className={INPUT}
            {...register("title")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-mode`} label="Mode" error={errors.mode?.message}>
            <Controller
              control={control}
              name="mode"
              render={({ field }) => (
                <OptionSelect
                  id={`${prefix}-mode`}
                  value={field.value}
                  options={(modes.data ?? []).map((m) => ({ id: m.id, name: modeLabel(m.name) }))}
                  placeholder="Choose…"
                  loading={modes.isPending}
                  error={modes.isError}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.mode}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-students`} label="Students trained" error={errors.numberOfStudents?.message}>
            <Input
              id={`${prefix}-students`}
              inputMode="numeric"
              placeholder="e.g. 120"
              aria-invalid={!!errors.numberOfStudents}
              className={INPUT}
              {...register("numberOfStudents")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-start`} label="Started" error={errors.startMonth?.message}>
            <Input
              id={`${prefix}-start`}
              type="month"
              max={currentMonth()}
              aria-invalid={!!errors.startMonth}
              className={INPUT}
              {...register("startMonth")}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-end`} label="Ended" error={isOngoing ? undefined : errors.endMonth?.message}>
            <Input
              id={`${prefix}-end`}
              type="month"
              max={currentMonth()}
              disabled={isOngoing}
              aria-invalid={!isOngoing && !!errors.endMonth}
              className={cn(INPUT, "disabled:opacity-60")}
              {...register("endMonth")}
            />
          </FormField>
        </div>

        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            {...register("isOngoing", {
              onChange: (e: { target: { checked: boolean } }) => {
                // Ongoing = no end month.
                if (e.target.checked) {
                  setValue("endMonth", "");
                  clearErrors("endMonth");
                }
              },
            })}
          />
          I still train here
        </label>

        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <FormField
              htmlFor={`${prefix}-skills`}
              label="Skills you taught"
              help="Pick from the list, or add your own."
              error={errors.skills?.message}
              counter={`${field.value.length}/${SKILLS_PER_ENTRY_MAX}`}
            >
              <SkillsPicker
                id={`${prefix}-skills`}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Search skills — e.g. Python"
                invalid={!!errors.skills}
                disabled={busy}
              />
            </FormField>
          )}
        />

        <FormField
          htmlFor={`${prefix}-description`}
          label="Anything to add?"
          optional
          error={errors.description?.message}
          counter={`${description.length}/${TRAINING_DESCRIPTION_MAX_LENGTH}`}
        >
          <textarea
            id={`${prefix}-description`}
            rows={3}
            maxLength={TRAINING_DESCRIPTION_MAX_LENGTH}
            placeholder="Batch size, audience, topics covered…"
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
              help="Upload a proof like a certificate, a thank-you letter, an invoice or a photo from the session."
              value={field.value}
              onChange={field.onChange}
              saved={item?.proof}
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
