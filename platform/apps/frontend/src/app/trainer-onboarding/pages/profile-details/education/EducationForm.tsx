import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Education } from "@trainerr/types";
import { Button, IconCheck, IconGraduationCap, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useCreateEducation, useDegreeTypes, useUpdateEducation } from "@/api/trainer-onboarding/education.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { LookupCombobox } from "../../../components/LookupCombobox";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT } from "../../../components/onboarding.styles";
import { OptionSelect } from "../../../components/OptionSelect";
import { ProofField } from "../ProofField";
import {
  GRADE_TYPE_OPTIONS,
  educationFormSchema,
  educationFormValues,
  toSaveEducationDto,
  type EducationFormValues,
} from "./education.form";

interface EducationFormProps {
  // Editing this entry; omitted = adding a new one.
  item?: Education;
  // Adding the first entry - the copy asks for the HIGHEST degree.
  first?: boolean;
  // Saved or cancelled - the section closes the form.
  onDone: () => void;
}

// Inline add / edit form. Saving is ONE call (POST or PUT) and closes the form; the list reloads.
export function EducationForm({ item, first, onDone }: EducationFormProps) {
  const create = useCreateEducation();
  const update = useUpdateEducation();
  const degreeTypes = useDegreeTypes();
  const busy = create.isPending || update.isPending;
  const prefix = `education-${item?.id ?? "new"}`;
  const heading = item ? "Edit education" : first ? "Add your highest degree" : "Add education";

  const { register, control, handleSubmit, formState } = useForm<EducationFormValues>({
    resolver: zodResolver(educationFormSchema(!!item)),
    defaultValues: educationFormValues(item),
    mode: "onTouched",
  });
  const errors = formState.errors;
  const isOngoing = useWatch({ control, name: "isOngoing" });

  const onSubmit = handleSubmit(async (values) => {
    const dto = toSaveEducationDto(values);
    try {
      if (item) await update.mutateAsync({ id: item.id, dto, proof: values.proof });
      else await create.mutateAsync({ dto, proof: values.proof! });
      toast.success(item ? "Education updated" : "Education added");
      onDone();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={heading}
      className="rounded-xl border border-brand/40 bg-white p-4 ring-4 ring-brand/5 sm:p-5"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{heading}</h3>

      <fieldset disabled={busy} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-degree`} label="Degree" error={errors.degreeType?.message}>
            <Controller
              control={control}
              name="degreeType"
              render={({ field }) => (
                <OptionSelect
                  id={`${prefix}-degree`}
                  value={field.value}
                  options={degreeTypes.data ?? []}
                  placeholder="Choose…"
                  loading={degreeTypes.isPending}
                  error={degreeTypes.isError}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.degreeType}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-field`} label="Field of study" error={errors.fieldOfStudy?.message}>
            <Controller
              control={control}
              name="fieldOfStudy"
              render={({ field }) => (
                <LookupCombobox
                  id={`${prefix}-field`}
                  kind="fields-of-study"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Search — e.g. Computer Science"
                  invalid={!!errors.fieldOfStudy}
                  disabled={busy}
                />
              )}
            />
          </FormField>
        </div>

        <FormField htmlFor={`${prefix}-specialization`} label="Specialization" optional error={errors.specialization?.message}>
          <Controller
            control={control}
            name="specialization"
            render={({ field }) => (
              <LookupCombobox
                id={`${prefix}-specialization`}
                kind="specializations"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Search — e.g. Artificial Intelligence"
                invalid={!!errors.specialization}
                disabled={busy}
              />
            )}
          />
        </FormField>

        <FormField htmlFor={`${prefix}-institution`} label="College, university or school" error={errors.institution?.message}>
          <Controller
            control={control}
            name="institution"
            render={({ field }) => (
              <LookupCombobox
                id={`${prefix}-institution`}
                kind="institutions"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Search institution — e.g. K.R. Mangalam University"
                icon={IconGraduationCap}
                invalid={!!errors.institution}
                disabled={busy}
              />
            )}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-start`} label="From (year)" error={errors.startYear?.message}>
            <Input
              id={`${prefix}-start`}
              inputMode="numeric"
              maxLength={4}
              placeholder="YYYY"
              aria-invalid={!!errors.startYear}
              className={INPUT}
              {...register("startYear")}
            />
          </FormField>
          <FormField
            htmlFor={`${prefix}-end`}
            label="To (year)"
            optional={isOngoing}
            help={isOngoing ? "Expected year of completion" : undefined}
            error={errors.endYear?.message}
          >
            <Input
              id={`${prefix}-end`}
              inputMode="numeric"
              maxLength={4}
              placeholder="YYYY"
              aria-invalid={!!errors.endYear}
              className={INPUT}
              {...register("endYear")}
            />
          </FormField>
        </div>

        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-ink">
          <input type="checkbox" className="size-4 accent-brand" {...register("isOngoing")} />
          I'm still studying
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-grade-type`} label="Grade type" optional error={errors.gradeType?.message}>
            <Controller
              control={control}
              name="gradeType"
              render={({ field }) => (
                <OptionSelect
                  id={`${prefix}-grade-type`}
                  value={field.value}
                  options={GRADE_TYPE_OPTIONS}
                  placeholder="No grade"
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.gradeType}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-grade`} label="Grade / score" optional error={errors.grade?.message}>
            <Input
              id={`${prefix}-grade`}
              inputMode="decimal"
              placeholder="e.g. 8.1 or 78.5"
              aria-invalid={!!errors.grade}
              className={INPUT}
              {...register("grade")}
            />
          </FormField>
        </div>

        <Controller
          control={control}
          name="proof"
          render={({ field }) => (
            <ProofField
              id={`${prefix}-proof`}
              help="Upload your degree certificate, provisional certificate or final marksheet."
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
