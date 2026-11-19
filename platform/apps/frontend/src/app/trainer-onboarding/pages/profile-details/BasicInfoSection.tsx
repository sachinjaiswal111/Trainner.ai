import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ABOUT_MAX_LENGTH, HEADLINE_MAX_LENGTH, type BasicInfo } from "@trainerr/types";
import { Button, IconCircleCheck, IconIdCard, IconLoader, IconSave, Input, cn, toast } from "@trainerr/ui";
import { useSaveBasicInfo } from "@/api/trainer-onboarding/basic-info.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { CityCombobox } from "../../components/CityCombobox";
import { FormField } from "../../components/FormField";
import { OnboardingCard } from "../../components/OnboardingCard";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT, TEXTAREA } from "../../components/onboarding.styles";
import { ProfilePhotoField } from "../../components/profile-photo/ProfilePhotoField";
import { usePendingPhoto } from "../../components/profile-photo/use-pending-photo";
import { SectionHeader } from "../../components/SectionHeader";
import { StateSelect } from "../../components/StateSelect";
import {
  basicInfoFormSchema,
  basicInfoFormValues,
  toSaveBasicInfoDto,
  type BasicInfoFormValues,
} from "../../onboarding.schemas";

const FORM_ID = "basic-info-form";

interface BasicInfoSectionProps {
  saved: BasicInfo;
  // Tells the page whether there are unsaved edits (Continue warns about them).
  onDirtyChange: (dirty: boolean) => void;
}

// "Basic information" of the profile details step. Owns its own state: the form (prefilled from the
// saved data) + a cropped-but-unsaved photo. Save sends both in ONE request; the answer
// becomes the new baseline (form reset, pending photo dropped).
export function BasicInfoSection({ saved, onDirtyChange }: BasicInfoSectionProps) {
  const save = useSaveBasicInfo();
  const photo = usePendingPhoto();
  // Bumped on reset so the city picker re-reads its value (it's also keyed by the state).
  const [formVersion, setFormVersion] = useState(0);

  const form = useForm<BasicInfoFormValues>({
    resolver: zodResolver(basicInfoFormSchema),
    defaultValues: basicInfoFormValues(saved),
    mode: "onTouched",
  });
  const { register, control, handleSubmit, reset, getValues, setValue, formState } = form;
  const errors = formState.errors;
  const [headline = "", about = "", state] = useWatch({ control, name: ["headline", "about", "state"] });

  const dirty = formState.isDirty || !!photo.pending;
  const hasSaved = !!saved.firstName;

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const resetTo = (values: BasicInfo) => {
    reset(basicInfoFormValues(values));
    photo.clear();
    setFormVersion((v) => v + 1);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const stored = await save.mutateAsync({ fields: toSaveBasicInfoDto(values), photo: photo.pending?.blob ?? null });
      resetTo(stored);
      toast.success("Basic information saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  const busy = save.isPending;

  return (
    <OnboardingCard>
      <SectionHeader icon={IconIdCard} title="Basic information" />

      <form id={FORM_ID} noValidate onSubmit={onSubmit} className="space-y-5">
        <ProfilePhotoField
          savedUrl={saved.photo?.url ?? null}
          pendingUrl={photo.pending?.previewUrl ?? null}
          onCropped={photo.set}
          onDiscard={photo.clear}
          disabled={busy}
        />

        <fieldset disabled={busy} className="space-y-5">
          <legend className="sr-only">Your name</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField htmlFor="firstName" label="First name" error={errors.firstName?.message}>
              <Input id="firstName" autoComplete="given-name" aria-invalid={!!errors.firstName} className={INPUT} {...register("firstName")} />
            </FormField>
            <FormField htmlFor="middleName" label="Middle name" optional error={errors.middleName?.message}>
              <Input id="middleName" autoComplete="additional-name" aria-invalid={!!errors.middleName} className={INPUT} {...register("middleName")} />
            </FormField>
            <FormField htmlFor="lastName" label="Last name" error={errors.lastName?.message}>
              <Input id="lastName" autoComplete="family-name" aria-invalid={!!errors.lastName} className={INPUT} {...register("lastName")} />
            </FormField>
          </div>
          <p className="-mt-3 text-xs text-ink-soft">As you'd like colleges to see it.</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField htmlFor="state" label="State" error={errors.state?.message}>
              <Controller
                control={control}
                name="state"
                render={({ field }) => (
                  <StateSelect
                    id="state"
                    value={field.value}
                    onChange={(next) => {
                      // A city belongs to one state: a different state means choosing the city again.
                      if (getValues("state")?.id !== next?.id) setValue("city", null, { shouldDirty: true });
                      field.onChange(next);
                    }}
                    onBlur={field.onBlur}
                    invalid={!!errors.state}
                    disabled={busy}
                  />
                )}
              />
            </FormField>
            <FormField htmlFor="city" label="City you're based in" error={errors.city?.message}>
              <Controller
                control={control}
                name="city"
                render={({ field }) => (
                  <CityCombobox
                    // Remount on reset or state change so the typed text starts from the value.
                    key={`${formVersion}-${state?.id ?? "none"}`}
                    id="city"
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

          <FormField
            htmlFor="headline"
            label="Headline"
            help="One line colleges see first - what you teach and your strongest credential."
            error={errors.headline?.message}
            counter={`${headline.length}/${HEADLINE_MAX_LENGTH}`}
          >
            <Input
              id="headline"
              maxLength={HEADLINE_MAX_LENGTH}
              placeholder="e.g. Java & Spring Boot Trainer · Software Engineer at XYZ"
              aria-invalid={!!errors.headline}
              className={INPUT}
              {...register("headline")}
            />
          </FormField>

          <FormField
            htmlFor="about"
            label="About you"
            optional
            error={errors.about?.message}
            counter={`${about.length}/${ABOUT_MAX_LENGTH}`}
          >
            <textarea
              id="about"
              rows={4}
              maxLength={ABOUT_MAX_LENGTH}
              placeholder="A few lines about how you teach and the results you get."
              aria-invalid={!!errors.about}
              className={TEXTAREA}
              {...register("about")}
            />
          </FormField>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-outline/30 pt-4">
          <span className={cn("mr-auto flex items-center gap-1.5 text-xs", dirty ? "text-amber-700" : "text-ink-soft")} aria-live="polite">
            {dirty ? (
              "Unsaved changes"
            ) : hasSaved ? (
              <>
                <IconCircleCheck className="size-4 text-emerald-600" /> Saved
              </>
            ) : (
              "Not saved yet"
            )}
          </span>
          {dirty && hasSaved && (
            <Button type="button" variant="outline" className={BTN_SECONDARY} disabled={busy} onClick={() => resetTo(saved)}>
              Discard
            </Button>
          )}
          <Button type="submit" className={BTN_PRIMARY} disabled={busy || (!dirty && hasSaved)}>
            {busy ? <IconLoader className="animate-spin" /> : <IconSave />}
            Save
          </Button>
        </div>
      </form>
    </OnboardingCard>
  );
}
