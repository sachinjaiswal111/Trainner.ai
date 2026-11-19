import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SKILLS_PER_ENTRY_MAX, WORK_DESCRIPTION_MAX_LENGTH, currentMonth, type WorkExperience } from "@trainerr/types";
import { Button, IconBriefcase, IconCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useCountries } from "@/api/trainer-onboarding/location.queries";
import {
  useCreateWorkExperience,
  useEmploymentTypes,
  useUpdateWorkExperience,
} from "@/api/trainer-onboarding/work-experience.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { CityCombobox } from "../../../components/CityCombobox";
import { FormField } from "../../../components/FormField";
import { LookupCombobox } from "../../../components/LookupCombobox";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, TEXTAREA } from "../../../components/onboarding.styles";
import { OptionSelect } from "../../../components/OptionSelect";
import { SkillsPicker } from "../../../components/SkillsPicker";
import { StateSelect } from "../../../components/StateSelect";
import { ProofField } from "../ProofField";
import {
  ROLE_CATEGORY_OPTIONS,
  toSaveWorkExperienceDto,
  workExperienceFormSchema,
  workExperienceFormValues,
  type WorkExperienceFormValues,
} from "./work-experience.form";

interface WorkExperienceFormProps {
  // Editing this entry; omitted = adding a new one.
  item?: WorkExperience;
  // Saved or cancelled - the section closes the form.
  onDone: () => void;
}

// Inline add / edit form. Saving is ONE call (POST or PUT) and closes the form; the list
// reloads. Country -> state -> city: each choice clears the ones after it.
export function WorkExperienceForm({ item, onDone }: WorkExperienceFormProps) {
  const create = useCreateWorkExperience();
  const update = useUpdateWorkExperience();
  const countries = useCountries();
  const employmentTypes = useEmploymentTypes();
  const busy = create.isPending || update.isPending;
  const prefix = `work-${item?.id ?? "new"}`;

  const { register, control, handleSubmit, setValue, clearErrors, formState } = useForm<WorkExperienceFormValues>({
    resolver: zodResolver(workExperienceFormSchema(!!item)),
    defaultValues: workExperienceFormValues(item),
    mode: "onTouched",
  });
  const errors = formState.errors;
  const [isOngoing, country, state, description = ""] = useWatch({ control, name: ["isOngoing", "country", "state", "description"] });

  const onSubmit = handleSubmit(async (values) => {
    const dto = toSaveWorkExperienceDto(values);
    try {
      if (item) await update.mutateAsync({ id: item.id, dto, proof: values.proof });
      else await create.mutateAsync({ dto, proof: values.proof! });
      toast.success(item ? "Experience updated" : "Experience added");
      onDone();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={item ? "Edit experience" : "Add experience"}
      className="rounded-xl border border-brand/40 bg-white p-4 ring-4 ring-brand/5 sm:p-5"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{item ? "Edit experience" : "Add experience"}</h3>

      <fieldset disabled={busy} className="space-y-4">
        <FormField htmlFor={`${prefix}-title`} label="Role / title" error={errors.title?.message}>
          <Input
            id={`${prefix}-title`}
            placeholder="e.g. Software Engineer, Visiting Faculty, Freelance Trainer"
            aria-invalid={!!errors.title}
            className={INPUT}
            {...register("title")}
          />
        </FormField>

        <FormField htmlFor={`${prefix}-company`} label="Company or organisation" error={errors.company?.message}>
          <Controller
            control={control}
            name="company"
            render={({ field }) => (
              <LookupCombobox
                id={`${prefix}-company`}
                kind="companies"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Search company — e.g. XYZ Technologies, Self-employed"
                icon={IconBriefcase}
                invalid={!!errors.company}
                disabled={busy}
              />
            )}
          />
        </FormField>

        <FormField
          htmlFor={`${prefix}-kind`}
          label="What kind of role was it?"
          help="We use this to work out your industry vs. training experience — you won't be asked for “years of experience”."
          error={errors.roleCategory?.message}
        >
          <Controller
            control={control}
            name="roleCategory"
            render={({ field }) => (
              <OptionSelect
                id={`${prefix}-kind`}
                value={field.value}
                options={ROLE_CATEGORY_OPTIONS}
                placeholder="Choose…"
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.roleCategory}
              />
            )}
          />
        </FormField>

        <FormField htmlFor={`${prefix}-type`} label="Employment type" error={errors.employmentType?.message}>
          <Controller
            control={control}
            name="employmentType"
            render={({ field }) => (
              <OptionSelect
                id={`${prefix}-type`}
                value={field.value}
                options={employmentTypes.data ?? []}
                placeholder="Choose…"
                loading={employmentTypes.isPending}
                error={employmentTypes.isError}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.employmentType}
              />
            )}
          />
        </FormField>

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
              placeholder={isOngoing ? "Present" : undefined}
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
          I currently do this
        </label>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField htmlFor={`${prefix}-country`} label="Country" error={errors.country?.message}>
            <Controller
              control={control}
              name="country"
              render={({ field }) => (
                <OptionSelect
                  id={`${prefix}-country`}
                  value={field.value}
                  options={countries.data ?? []}
                  placeholder="Select the country"
                  loading={countries.isPending}
                  error={countries.isError}
                  onChange={(next) => {
                    // A different country means choosing the state and city again.
                    if (field.value?.id !== next?.id) {
                      setValue("state", null);
                      setValue("city", null);
                    }
                    field.onChange(next);
                  }}
                  onBlur={field.onBlur}
                  invalid={!!errors.country}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-state`} label="State" error={errors.state?.message}>
            <Controller
              control={control}
              name="state"
              render={({ field }) => (
                <StateSelect
                  id={`${prefix}-state`}
                  countryId={country?.id ?? null}
                  value={field.value}
                  onChange={(next) => {
                    if (field.value?.id !== next?.id) setValue("city", null);
                    field.onChange(next);
                  }}
                  onBlur={field.onBlur}
                  invalid={!!errors.state}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-city`} label="City" error={errors.city?.message}>
            <Controller
              control={control}
              name="city"
              render={({ field }) => (
                <CityCombobox
                  // Remount on state change so the typed text starts from the value.
                  key={state?.id ?? "none"}
                  id={`${prefix}-city`}
                  stateId={state?.id ?? null}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.city}
                  disabled={busy}
                />
              )}
            />
          </FormField>
        </div>

        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <FormField
              htmlFor={`${prefix}-skills`}
              label="Skills you used"
              help="Pick from the list, or add your own."
              error={errors.skills?.message}
              counter={`${field.value.length}/${SKILLS_PER_ENTRY_MAX}`}
            >
              <SkillsPicker
                id={`${prefix}-skills`}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={!!errors.skills}
                disabled={busy}
              />
            </FormField>
          )}
        />

        <FormField
          htmlFor={`${prefix}-description`}
          label="What did you do?"
          error={errors.description?.message}
          counter={`${description.length}/${WORK_DESCRIPTION_MAX_LENGTH}`}
        >
          <textarea
            id={`${prefix}-description`}
            rows={3}
            maxLength={WORK_DESCRIPTION_MAX_LENGTH}
            placeholder="One or two lines is plenty."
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
              help="Upload a proof like salary screenshots, an offer letter or a pay slip — anything that shows you did this role."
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
