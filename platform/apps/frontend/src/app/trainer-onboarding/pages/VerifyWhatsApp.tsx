import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { API_ERROR_CODE, OTP_LENGTH, PASSWORD_MIN_LENGTH, type SaveVerifyStepDto } from "@trainerr/types";
import { Button, IconAlert, IconCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { USER_ROLE } from "@trainerr/permissions";
import { useMe } from "@/api/auth/me.queries";
import { useSaveVerifyStep, useVerifyStep } from "@/api/trainer-onboarding/verify-step.queries";
import { useRequestTrainerOtp } from "@/api/trainer-verification/request-trainer-otp.queries";
import { useVerifyTrainerOtp } from "@/api/trainer-verification/verify-trainer-otp.queries";
import { OtpInput } from "@/components/OtpInput";
import { PasswordInput } from "@/components/PasswordInput";
import { INDIA_DIAL_CODE, formatWhatsapp, onlyMobileDigits, toE164 } from "@/lib/phone";
import { getApiErrorCode, getApiErrorMessage, getOtpCooldownSeconds } from "@/types/api.types";
import { FormField } from "../components/FormField";
import { OnboardingCard } from "../components/OnboardingCard";
import { BTN_PRIMARY, INPUT } from "../components/onboarding.styles";
import { PageTitle } from "../components/PageTitle";
import { PrivacyNote } from "../components/PrivacyNote";
import { StepFooter } from "../components/StepFooter";
import {
  verifyDetailsFormSchema,
  verifyEmailFormSchema,
  type VerifyDetailsFormValues,
  type VerifyEmailFormValues,
} from "../onboarding.schemas";
import { nextOnboardingStepPath } from "../onboarding-steps";

const STEP = 1;
const EMAIL_HELP = "Used to sign in and for our team to reach you. Never shown to colleges.";
const PASSWORD_HELP = `At least ${PASSWORD_MIN_LENGTH} characters. Log in later with your WhatsApp number + this password, or a code.`;

// Onboarding step 1: (1) email + WhatsApp number + password -> code sent on WhatsApp,
// (2) code -> verified = users row created + signed in -> email + password saved -> next step.
// Coming back signed in shows the verified number + email (+ password only if none is set).
export default function VerifyWhatsappPage() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const verifiedNumber = me?.role === USER_ROLE.TRAINER ? me.whatsappNumber : null;
  const saveStep = useSaveVerifyStep();

  // E.164 number the code was sent to (null = not sent yet) + seconds until resend.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resendAfter, setResendAfter] = useState(0);
  // Typed before the code was sent; saved once the number is verified.
  const [details, setDetails] = useState<{ email: string; password: string }>({ email: "", password: "" });

  const saveAndContinue = async (input: SaveVerifyStepDto) => {
    try {
      await saveStep.mutateAsync(input);
      const next = nextOnboardingStepPath(STEP);
      if (next) navigate(next);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not save your details"));
    }
  };

  if (verifiedNumber && !sentTo) {
    return (
      <VerifiedView
        whatsappNumber={verifiedNumber}
        saving={saveStep.isPending}
        onContinue={saveAndContinue}
      />
    );
  }

  return (
    <>
      <PageTitle
        title="Verify your WhatsApp number"
        subtitle="Your WhatsApp number is how you sign in - with your password or a one-time code. We also use it and your email to reach you about requests."
      />
      <div className="max-w-xl space-y-4">
        <OnboardingCard>
          {sentTo ? (
            <OtpStep
              whatsappNumber={sentTo}
              resendAfter={resendAfter}
              saving={saveStep.isPending}
              onChangeNumber={() => setSentTo(null)}
              onVerified={() => saveAndContinue(details)}
            />
          ) : (
            <DetailsStep
              defaults={details}
              onSent={(values, resendInSeconds) => {
                setDetails({ email: values.email, password: values.password });
                setResendAfter(resendInSeconds);
                setSentTo(toE164(values.mobile));
              }}
            />
          )}
        </OnboardingCard>
        <PrivacyNote>
          Your WhatsApp number and email are only for signing in and for our team to reach you. They're never shown on
          your profile or shared with colleges.
        </PrivacyNote>
      </div>
    </>
  );
}

/* ---------- (1) email + number ---------- */

interface DetailsStepProps {
  defaults: { email: string; password: string };
  onSent: (values: VerifyDetailsFormValues, resendInSeconds: number) => void;
}

function DetailsStep({ defaults, onSent }: DetailsStepProps) {
  const requestOtp = useRequestTrainerOtp();
  const form = useForm<VerifyDetailsFormValues>({
    resolver: zodResolver(verifyDetailsFormSchema),
    defaultValues: { email: defaults.email, mobile: "", password: defaults.password },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const res = await requestOtp.mutateAsync({ whatsappNumber: toE164(values.mobile) });
      toast.success(res.message);
      onSent(values, res.data.resendAvailableInSeconds);
    } catch (e) {
      // A code was already sent recently and is still valid - let them enter it.
      const wait = getOtpCooldownSeconds(e);
      if (wait !== undefined) return onSent(values, wait);
      form.setError("mobile", { message: getApiErrorMessage(e, "Could not send the code") });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField htmlFor="email" label="Email address *" help={EMAIL_HELP} error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={!!errors.email}
          className={INPUT}
          {...form.register("email")}
        />
      </FormField>
      <FormField htmlFor="mobile" label="WhatsApp number" error={errors.mobile?.message}>
        <div className="flex gap-2">
          <span className="inline-flex shrink-0 items-center rounded-lg border border-outline/60 bg-surface-low px-3 text-sm text-ink">
            🇮🇳 {INDIA_DIAL_CODE}
          </span>
          <Input
            id="mobile"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            autoComplete="tel-national"
            placeholder="98XXX XXXXX"
            aria-invalid={!!errors.mobile}
            className={INPUT}
            {...form.register("mobile", {
              onChange: (e: ChangeEvent<HTMLInputElement>) => {
                e.target.value = onlyMobileDigits(e.target.value);
              },
            })}
          />
        </div>
      </FormField>
      <FormField htmlFor="password" label="Create a password *" help={PASSWORD_HELP} error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          className={INPUT}
          {...form.register("password")}
        />
      </FormField>
      <Button type="submit" disabled={requestOtp.isPending} className={cn(BTN_PRIMARY, "w-full")}>
        {requestOtp.isPending && <IconLoader className="animate-spin" />} Send code on WhatsApp
      </Button>
    </form>
  );
}

/* ---------- (2) code ---------- */

interface OtpStepProps {
  whatsappNumber: string;
  resendAfter: number;
  saving: boolean;
  onChangeNumber: () => void;
  onVerified: () => void;
}

function OtpStep({ whatsappNumber, resendAfter, saving, onChangeNumber, onVerified }: OtpStepProps) {
  const requestOtp = useRequestTrainerOtp();
  const verifyOtp = useVerifyTrainerOtp();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [resendIn, setResendIn] = useState(resendAfter);
  const busy = verifyOtp.isPending || saving;

  // Resend countdown (the backend enforces the real cooldown).
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const verify = async (otp: string) => {
    if (busy || otp.length !== OTP_LENGTH) return;
    setError(undefined);
    try {
      await verifyOtp.mutateAsync({ whatsappNumber, otp }); // signs the trainer in
      toast.success("WhatsApp verified");
      onVerified();
    } catch (e) {
      const errorCode = getApiErrorCode(e);
      if (errorCode === API_ERROR_CODE.OTP_EXPIRED || errorCode === API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS) setCode("");
      setError(getApiErrorMessage(e, "Could not verify the code"));
    }
  };

  const resend = async () => {
    try {
      const res = await requestOtp.mutateAsync({ whatsappNumber });
      toast.success(res.message);
      setCode("");
      setError(undefined);
      setResendIn(res.data.resendAvailableInSeconds);
    } catch (e) {
      const wait = getOtpCooldownSeconds(e);
      if (wait !== undefined) setResendIn(wait);
      toast.error(getApiErrorMessage(e, "Could not send the code"));
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-ink">
          Enter the {OTP_LENGTH}-digit code sent to <span className="font-semibold">{formatWhatsapp(whatsappNumber)}</span>{" "}
          on WhatsApp
        </p>
        <button
          type="button"
          onClick={onChangeNumber}
          disabled={busy}
          className="mt-0.5 text-xs font-semibold text-brand hover:underline disabled:opacity-50"
        >
          Change number
        </button>
      </div>

      <OtpInput
        value={code}
        autoFocus
        invalid={!!error}
        disabled={busy}
        onChange={(v) => {
          setCode(v);
          setError(undefined);
        }}
        onComplete={verify}
      />
      {error && (
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <IconAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => verify(code)}
          disabled={busy || code.length !== OTP_LENGTH}
          className={BTN_PRIMARY}
        >
          {busy && <IconLoader className="animate-spin" />} Verify
        </Button>
        {resendIn > 0 ? (
          <span className="text-xs text-ink-soft">Resend in {resendIn}s</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={requestOtp.isPending || busy}
            className="text-xs font-semibold text-brand hover:underline disabled:opacity-50"
          >
            Resend code
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- (3) already verified ---------- */

interface VerifiedViewProps {
  whatsappNumber: string;
  saving: boolean;
  onContinue: (input: SaveVerifyStepDto) => void;
}

function VerifiedView({ whatsappNumber, saving, onContinue }: VerifiedViewProps) {
  const { data: saved } = useVerifyStep(true); // this step's saved data
  const savedEmail = saved?.email;
  const needsPassword = saved ? !saved.hasPassword : false;
  const form = useForm<VerifyEmailFormValues>({ resolver: zodResolver(verifyEmailFormSchema), defaultValues: { email: "" } });
  const { errors } = form.formState;

  // Prefill from the saved step (don't clobber what they've typed).
  useEffect(() => {
    if (savedEmail && !form.getValues("email")) form.reset({ email: savedEmail });
  }, [savedEmail, form]);

  return (
    <>
      <PageTitle title="WhatsApp verified" subtitle="You're signed in with this number. Add your email to continue." />
      <OnboardingCard className="max-w-xl">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <IconCheck className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold break-words text-ink">{formatWhatsapp(whatsappNumber)}</p>
            <p className="text-sm text-ink-soft">Verified · used only to sign you in and for our team to reach you</p>
          </div>
        </div>
        <form
          id="verify-email-form"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            if (needsPassword && !values.password) {
              return form.setError("password", { message: "Create a password to continue" });
            }
            onContinue({ email: values.email, password: needsPassword ? values.password : undefined });
          })}
          className="mt-5 border-t border-outline/30 pt-4"
        >
          <FormField htmlFor="email" label="Email address *" help={EMAIL_HELP} error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              className={INPUT}
              {...form.register("email")}
            />
          </FormField>
          {needsPassword && (
            <FormField
              htmlFor="password"
              label="Create a password *"
              help={PASSWORD_HELP}
              error={errors.password?.message}
              className="mt-4"
            >
              <PasswordInput
                id="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                className={INPUT}
                {...form.register("password", { setValueAs: (v: string) => v || undefined })}
              />
            </FormField>
          )}
        </form>
      </OnboardingCard>
      <StepFooter nextForm="verify-email-form" loading={saving} />
    </>
  );
}
