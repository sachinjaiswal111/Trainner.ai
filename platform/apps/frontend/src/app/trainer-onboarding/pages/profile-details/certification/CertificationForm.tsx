import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH, type Certification } from "@trainerr/types";
import { Button, IconAward, IconBadgeCheck, IconCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useCreateCertification, useUpdateCertification } from "@/api/trainer-onboarding/certification.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { LookupCombobox } from "../../../components/LookupCombobox";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT } from "../../../components/onboarding.styles";
import { ProofField } from "../ProofField";
import {
  certificationFormSchema,
  certificationFormValues,
  toSaveCertificationDto,
  type CertificationFormValues,
} from "./certification.form";

interface CertificationFormProps {
  // Editing this entry; omitted = adding a new one.
  item?: Certification;
  // Saved or cancelled - the section closes the form.
  onDone: () => void;
}

// Inline add / edit form. Saving is ONE call (POST or PUT) and closes the form; the list reloads.
export function CertificationForm({ item, onDone }: CertificationFormProps) {
  const create = useCreateCertification();
  const update = useUpdateCertification();
  const busy = create.isPending || update.isPending;
  const prefix = `certification-${item?.id ?? "new"}`;

  const { register, control, handleSubmit, setValue, trigger, formState } = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationFormSchema(!!item?.file)),
    defaultValues: certificationFormValues(item),
    mode: "onTouched",
  });
  const errors = formState.errors;

  const onSubmit = handleSubmit(async (values) => {
    const dto = toSaveCertificationDto(values);
    try {
      if (item) await update.mutateAsync({ id: item.id, dto, file: values.file });
      else await create.mutateAsync({ dto, file: values.file });
      toast.success(item ? "Certification updated" : "Certification added");
      onDone();
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  // The file and the link satisfy one rule together - re-check the link's message on file changes.
  const revalidateLink = () => {
    if (formState.isSubmitted) void trigger("url");
  };

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={item ? "Edit certification" : "Add certification"}
      className="rounded-xl border border-brand/40 bg-white p-4 ring-4 ring-brand/5 sm:p-5"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{item ? "Edit certification" : "Add certification"}</h3>

      <fieldset disabled={busy} className="space-y-4">
        <FormField htmlFor={`${prefix}-name`} label="Certification" error={errors.certification?.message}>
          <Controller
            control={control}
            name="certification"
            render={({ field }) => (
              <LookupCombobox
                id={`${prefix}-name`}
                kind="certification-names"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="Search — e.g. AWS Solutions Architect – Associate"
                icon={IconAward}
                invalid={!!errors.certification}
                disabled={busy}
              />
            )}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-issuer`} label="Issued by" error={errors.issuer?.message}>
            <Controller
              control={control}
              name="issuer"
              render={({ field }) => (
                <LookupCombobox
                  id={`${prefix}-issuer`}
                  kind="issuers"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Search — e.g. Amazon Web Services"
                  icon={IconBadgeCheck}
                  invalid={!!errors.issuer}
                  disabled={busy}
                />
              )}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-issued`} label="Year issued" error={errors.issueYear?.message}>
            <Input
              id={`${prefix}-issued`}
              inputMode="numeric"
              maxLength={4}
              placeholder="YYYY"
              aria-invalid={!!errors.issueYear}
              className={INPUT}
              {...register("issueYear")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor={`${prefix}-expires`} label="Expires (year)" optional error={errors.expiryYear?.message}>
            <Input
              id={`${prefix}-expires`}
              inputMode="numeric"
              maxLength={4}
              placeholder="YYYY — leave empty if it doesn't expire"
              aria-invalid={!!errors.expiryYear}
              className={INPUT}
              {...register("expiryYear")}
            />
          </FormField>
          <FormField htmlFor={`${prefix}-credential`} label="Credential ID" optional error={errors.credentialId?.message}>
            <Input
              id={`${prefix}-credential`}
              maxLength={CERTIFICATION_CREDENTIAL_ID_MAX_LENGTH}
              aria-invalid={!!errors.credentialId}
              className={INPUT}
              {...register("credentialId")}
            />
          </FormField>
        </div>

        <FormField
          htmlFor={`${prefix}-url`}
          label="Verification link"
          help="Add the link, the certificate file below, or both."
          error={errors.url?.message}
        >
          <Input
            id={`${prefix}-url`}
            type="url"
            placeholder="https://"
            aria-invalid={!!errors.url}
            className={INPUT}
            {...register("url")}
          />
        </FormField>

        <Controller
          control={control}
          name="file"
          render={({ field }) => (
            <ProofField
              id={`${prefix}-file`}
              label="Certificate file"
              optional
              help="Upload the certificate (needed if you don't add a verification link)."
              value={field.value}
              onChange={(file) => {
                field.onChange(file);
                revalidateLink();
              }}
              saved={item?.file}
              onSavedRemovedChange={(removed) => {
                setValue("removeFile", removed);
                revalidateLink();
              }}
              busy={busy}
              error={errors.file?.message}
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
