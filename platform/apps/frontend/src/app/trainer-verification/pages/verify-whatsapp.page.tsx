import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { API_ERROR_CODE, TRAINER_OTP_LENGTH, type TrainerOtpCooldownDetail } from "@trainerr/types";
import { Button, IconLoader, Input, Label, toast } from "@trainerr/ui";
import { useRequestTrainerOtp } from "@/api/trainer-verification/request-trainer-otp.queries";
import { useVerifyTrainerOtp } from "@/api/trainer-verification/verify-trainer-otp.queries";
import { AuthCard } from "@/app/auth/components/auth-card";
import { FieldError } from "@/app/auth/components/field-error";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { useTrainerVerificationStore } from "@/stores/trainer-verification.store";
import { getApiErrorCode, getApiErrorMessage, type ApiErrorBody } from "@/types/api.types";
import {
  trainerOtpFormSchema,
  whatsappNumberFormSchema,
  type TrainerOtpFormValues,
  type WhatsappNumberFormValues,
} from "../trainer-verification.schemas";

// Seconds to wait from an OTP_RESEND_COOLDOWN (429) failure, if that's what it is.
function cooldownSeconds(error: unknown): number | undefined {
  if (getApiErrorCode(error) !== API_ERROR_CODE.OTP_RESEND_COOLDOWN || !isAxiosError<ApiErrorBody>(error)) return undefined;
  const detail = error.response?.data.errors?.[0] as TrainerOtpCooldownDetail | undefined;
  return detail?.retryAfterSeconds;
}

// Trainer onboarding step 1: (1) WhatsApp number -> code sent via WhatsApp,
// (2) code -> verified -> next onboarding step. Separate from admin auth.
export default function VerifyWhatsappPage() {
  const navigate = useNavigate();
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const [resendInSeconds, setResendInSeconds] = useState(0);

  const requestOtpMutation = useRequestTrainerOtp();
  const verifyOtpMutation = useVerifyTrainerOtp();

  const numberForm = useForm<WhatsappNumberFormValues>({
    resolver: zodResolver(whatsappNumberFormSchema),
    defaultValues: { whatsappNumber: "" },
  });
  const otpForm = useForm<TrainerOtpFormValues>({ resolver: zodResolver(trainerOtpFormSchema), defaultValues: { otp: "" } });

  // Resend countdown (the backend enforces the real cooldown).
  useEffect(() => {
    if (resendInSeconds <= 0) return;
    const id = setTimeout(() => setResendInSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendInSeconds]);

  const startCooldown = (seconds: number) => setResendInSeconds(seconds);

  const sendCode = async (targetNumber: string) => {
    if (requestOtpMutation.isPending) return;
    try {
      const res = await requestOtpMutation.mutateAsync({ whatsappNumber: targetNumber });
      toast.success(res.message);
      startCooldown(res.data.resendAvailableInSeconds);
      otpForm.reset();
      setWhatsappNumber(targetNumber);
    } catch (e) {
      const wait = cooldownSeconds(e);
      if (wait !== undefined) {
        // A code was already sent recently and is still valid - let them enter it.
        startCooldown(wait);
        setWhatsappNumber(targetNumber);
      }
      toast.error(getApiErrorMessage(e, "Could not send the code"));
    }
  };

  const onRequestOtp = numberForm.handleSubmit((values) => sendCode(values.whatsappNumber));

  const onVerifyOtp = otpForm.handleSubmit(async (values) => {
    if (!whatsappNumber || verifyOtpMutation.isPending) return;
    try {
      const result = await verifyOtpMutation.mutateAsync({ whatsappNumber, otp: values.otp });
      useTrainerVerificationStore.getState().setVerified(result);
      toast.success("WhatsApp number verified");
      navigate(ROUTE_PATHS.TRAINER_ONBOARDING, { replace: true });
    } catch (e) {
      const code = getApiErrorCode(e);
      if (code === API_ERROR_CODE.OTP_EXPIRED || code === API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS) otpForm.reset();
      otpForm.setError("otp", { message: getApiErrorMessage(e, "Could not verify the code") });
    }
  });

  if (!whatsappNumber) {
    return (
      <AuthCard title="Verify your WhatsApp number" description="We'll send a 6-digit code to your WhatsApp.">
        <form onSubmit={onRequestOtp} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="whatsappNumber">WhatsApp number</Label>
            <Input
              id="whatsappNumber"
              type="tel"
              placeholder="+919876543210"
              autoComplete="tel"
              {...numberForm.register("whatsappNumber")}
            />
            <FieldError message={numberForm.formState.errors.whatsappNumber?.message} />
          </div>
          <Button type="submit" disabled={requestOtpMutation.isPending}>
            {requestOtpMutation.isPending && <IconLoader className="animate-spin" />} Continue
          </Button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Enter the code" description={`Enter the code sent to ${whatsappNumber} on WhatsApp.`}>
      <form onSubmit={onVerifyOtp} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="otp">Code</Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={TRAINER_OTP_LENGTH}
            {...otpForm.register("otp")}
          />
          <FieldError message={otpForm.formState.errors.otp?.message} />
        </div>
        <Button type="submit" disabled={verifyOtpMutation.isPending}>
          {verifyOtpMutation.isPending && <IconLoader className="animate-spin" />} Verify
        </Button>
        <div className="flex justify-between text-sm">
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => setWhatsappNumber(null)}
            disabled={verifyOtpMutation.isPending}
          >
            Change number
          </button>
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => sendCode(whatsappNumber)}
            disabled={requestOtpMutation.isPending || verifyOtpMutation.isPending || resendInSeconds > 0}
          >
            {resendInSeconds > 0 ? `Resend code in ${resendInSeconds}s` : "Resend code"}
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
