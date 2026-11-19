import { useEffect, type ComponentProps } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Compensation } from "@trainerr/types";
import { Button, IconBanknote, IconCheck, IconLoader, IconLock, Input, cn, toast } from "@trainerr/ui";
import { useSaveCompensation } from "@/api/trainer-onboarding/compensation.queries";
import { getApiErrorMessage } from "@/types/api.types";
import { FormField } from "../../../components/FormField";
import { OnboardingCard } from "../../../components/OnboardingCard";
import { BTN_PRIMARY, INPUT } from "../../../components/onboarding.styles";
import {
  compensationFormSchema,
  compensationFormValues,
  toSaveCompensationDto,
  type CompensationFormOutput,
  type CompensationFormValues,
} from "./compensation.form";

interface CompensationCardProps {
  saved: Compensation;
  // Tells the page about unsaved changes (Continue asks to save first).
  onDirtyChange: (dirty: boolean) => void;
}

// One amount box: ₹ prefix, unit suffix.
function FeeInput({ id, unit, placeholder, invalid, ...props }: ComponentProps<"input"> & { unit: string; invalid: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-ink-soft">₹</span>
      <Input
        id={id}
        inputMode="numeric"
        placeholder={placeholder}
        aria-invalid={invalid}
        className={cn(INPUT, "pr-16 pl-8")}
        {...props}
      />
      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-ink-soft">/ {unit}</span>
    </div>
  );
}

// "Your usual fee" (PRIVATE, optional): per hour / per day in whole rupees + open to negotiation.
// Own Save button, shown only while something changed; the form resets to what the server stored.
export function CompensationCard({ saved, onDirtyChange }: CompensationCardProps) {
  const save = useSaveCompensation();
  const { register, control, handleSubmit, reset, formState } = useForm<CompensationFormValues, unknown, CompensationFormOutput>({
    resolver: zodResolver(compensationFormSchema),
    defaultValues: compensationFormValues(saved),
    mode: "onTouched",
  });
  const { errors, isDirty } = formState;

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const data = await save.mutateAsync(toSaveCompensationDto(values));
      reset(compensationFormValues(data));
      toast.success("Fee saved");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save - please try again."));
    }
  });

  return (
    <OnboardingCard>
      <form noValidate onSubmit={onSubmit} aria-labelledby="fee-title">
        <div className="flex flex-wrap items-center gap-2">
          <IconBanknote className="size-5 text-brand" />
          <h2 id="fee-title" className="text-lg font-semibold text-ink">
            Your usual fee
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
            <IconLock className="size-3.5" /> Private · optional
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          Optional — this is private and won't be shown publicly. It only helps our team prepare when a college makes an offer.
        </p>

        <fieldset disabled={save.isPending} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-outline/40 p-4">
            <FormField htmlFor="fee-per-hour" label="Per hour" error={errors.perHour?.message}>
              <FeeInput id="fee-per-hour" unit="hour" placeholder="e.g. 2500" invalid={!!errors.perHour} {...register("perHour")} />
            </FormField>
          </div>
          <div className="rounded-xl border border-outline/40 p-4">
            <FormField htmlFor="fee-per-day" label="Per day" error={errors.perDay?.message}>
              <FeeInput id="fee-per-day" unit="day" placeholder="e.g. 15000" invalid={!!errors.perDay} {...register("perDay")} />
            </FormField>
          </div>
        </fieldset>
        <p className="mt-3 text-xs text-ink-soft">Fill one, both or neither.</p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Controller
            control={control}
            name="isNegotiable"
            render={({ field }) => (
              <label className="inline-flex cursor-pointer items-center gap-3 text-sm text-ink">
                <button
                  type="button"
                  role="switch"
                  aria-checked={field.value}
                  disabled={save.isPending}
                  onClick={() => field.onChange(!field.value)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:ring-[3px] focus-visible:ring-brand/25 focus-visible:outline-none",
                    field.value ? "bg-brand" : "bg-outline/60",
                  )}
                >
                  <span className={cn("inline-block size-5 rounded-full bg-white shadow transition", field.value ? "translate-x-5.5" : "translate-x-0.5")} />
                </button>
                Open to negotiation
              </label>
            )}
          />
          {isDirty && (
            <Button type="submit" className={cn(BTN_PRIMARY, "h-10")} disabled={save.isPending}>
              {save.isPending ? <IconLoader className="animate-spin" /> : <IconCheck />}
              Save fee
            </Button>
          )}
        </div>
      </form>
    </OnboardingCard>
  );
}
