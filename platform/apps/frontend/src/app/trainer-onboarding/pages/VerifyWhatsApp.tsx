import { useEffect, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { API_ERROR_CODE, OTP_LENGTH, PASSWORD_MIN_LENGTH, type RegisterRequestOtpDto } from "@trainerr/types";
import { Button, IconAlert, IconBadgeCheck, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { USER_ROLE } from "@trainerr/permissions";
import { useMe } from "@/api/auth/me.queries";
import { useRequestRegisterOtp, useVerifyRegistration } from "@/api/user-auth/register.queries";
import { OtpInput } from "@/components/OtpInput";
import { PasswordInput } from "@/components/PasswordInput";
import { INDIA_DIAL_CODE, formatWhatsapp, onlyMobileDigits, toE164 } from "@/lib/phone";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { getApiErrorCode, getApiErrorMessage, getOtpCooldownSeconds } from "@/types/api.types";
import { FormField } from "../components/FormField";
import { OnboardingCard } from "../components/OnboardingCard";
import { BTN_PRIMARY, INPUT } from "../components/onboarding.styles";
import { PageTitle } from "../components/PageTitle";
import { PrivacyNote } from "../components/PrivacyNote";
import { StepFooter } from "../components/StepFooter";
import { verifyDetailsFormSchema, type VerifyDetailsFormValues } from "../onboarding.schemas";
import { nextOnboardingStepPath } from "../onboarding-steps";

const STEP = 1;
const EMAIL_HELP = "Used to sign in and for our team to reach you. Never shown to colleges.";
const PASSWORD_HELP = `At least ${PASSWORD_MIN_LENGTH} characters. Log in later with your WhatsApp number + this password, or a code.`;

// Onboarding step 1 = trainer REGISTRATION (real backend, /user/auth/register):
// (1) email + WhatsApp number + password -> the whole form is validated and a
// code is sent on WhatsApp, (2) code -> account created + signed in (cookie) ->
// next step. Role is TRAINER for now. Coming back signed in (Back / stepper)
// shows the verified number + email instead (from /user/auth/me, read-only).
export default function VerifyWhatsappPage() {
  const { data: me } = useMe();
  if (me?.role === USER_ROLE.TRAINER && me.whatsappNumber) {
    return <VerifiedView whatsappNumber={me.whatsappNumber} email={me.email} />;
  }
  return <RegistrationForm />;
}

/* ---------- signed in: already verified ---------- */

function VerifiedView({ whatsappNumber, email }: { whatsappNumber: string; email: string | null }) {
  const navigate = useNavigate();
  const next = nextOnboardingStepPath(STEP);

  return (
    <>
      <PageTitle title="Your account" subtitle="You're registered and signed in with this WhatsApp number." />
      <div className="max-w-xl space-y-4">
        <OnboardingCard>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs font-semibold text-ink-soft">WhatsApp number</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <span className="font-semibold break-words text-ink">{formatWhatsapp(whatsappNumber)}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <IconBadgeCheck className="size-3.5" /> Verified
                </span>
              </dd>
            </div>
            <div className="border-t border-outline/30 pt-4">
              <dt className="text-xs font-semibold text-ink-soft">Email address</dt>
              <dd className="mt-1 font-semibold break-words text-ink">{email ?? "-"}</dd>
            </div>
          </dl>
        </OnboardingCard>
        <PrivacyNote>
          Your WhatsApp number and email are only for signing in and for our team to reach you. They're never shown on
          your profile or shared with colleges.
        </PrivacyNote>
      </div>
      <StepFooter onNext={next ? () => navigate(next) : undefined} disabled={!next} />
    </>
  );
}

/* ---------- signed out: registration ---------- */

function RegistrationForm() {
  const navigate = useNavigate();
  // The registration form as sent with request-otp (number in E.164); null = code not sent yet.
  const [registration, setRegistration] = useState<RegisterRequestOtpDto | null>(null);
  const [resendAfter, setResendAfter] = useState(0);
  // Kept so "Change number" refills the form with what was typed.
  const [typed, setTyped] = useState<VerifyDetailsFormValues | null>(null);

  return (
    <>
      <PageTitle
        title="Verify your WhatsApp number"
        subtitle="Your WhatsApp number is how you sign in - with your password or a one-time code. We also use it and your email to reach you about requests."
      />
      <div className="max-w-xl space-y-4">
        <OnboardingCard>
          {registration ? (
            <OtpStep
              registration={registration}
              resendAfter={resendAfter}
              onChangeNumber={() => setRegistration(null)}
              onRegistered={() => {
                const next = nextOnboardingStepPath(STEP);
                if (next) navigate(next);
              }}
            />
          ) : (
            <DetailsStep
              defaults={typed}
              onSent={(values, sent, resendInSeconds) => {
                setTyped(values);
                setResendAfter(resendInSeconds);
                setRegistration(sent);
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

// 409 ALREADY_REGISTERED: the number or email has an account - nothing to
// register, the person logs in instead.
function AlreadyRegistered({ message }: { message: string }) {
  return (
    <p role="alert" className="flex flex-wrap items-center gap-1 text-xs text-destructive">
      <IconAlert className="size-3.5 shrink-0" />
      {message}
      <Link to={ROUTE_PATHS.LOGIN} className="font-semibold text-brand hover:underline">
        Log in
      </Link>
    </p>
  );
}

/* ---------- (1) email + number + password ---------- */

interface DetailsStepProps {
  defaults: VerifyDetailsFormValues | null;
  onSent: (values: VerifyDetailsFormValues, sent: RegisterRequestOtpDto, resendInSeconds: number) => void;
}

function DetailsStep({ defaults, onSent }: DetailsStepProps) {
  const requestOtp = useRequestRegisterOtp();
  const [alreadyRegistered, setAlreadyRegistered] = useState<string>();
  const form = useForm<VerifyDetailsFormValues>({
    resolver: zodResolver(verifyDetailsFormSchema),
    defaultValues: defaults ?? { email: "", mobile: "", password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setAlreadyRegistered(undefined);
    const registration: RegisterRequestOtpDto = {
      whatsappNumber: toE164(values.mobile),
      email: values.email,
      password: values.password,
      role: USER_ROLE.TRAINER,
    };
    try {
      const res = await requestOtp.mutateAsync(registration);
      toast.success(res.message);
      onSent(values, registration, res.data.resendAvailableInSeconds);
    } catch (e) {
      if (getApiErrorCode(e) === API_ERROR_CODE.ALREADY_REGISTERED) {
        return setAlreadyRegistered(getApiErrorMessage(e, "This email or WhatsApp number is already registered."));
      }
      // A code was already sent recently and is still valid - let them enter it.
      const wait = getOtpCooldownSeconds(e);
      if (wait !== undefined) return onSent(values, registration, wait);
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
      {alreadyRegistered && <AlreadyRegistered message={alreadyRegistered} />}
      <Button type="submit" disabled={requestOtp.isPending} className={cn(BTN_PRIMARY, "w-full")}>
        {requestOtp.isPending && <IconLoader className="animate-spin" />} Send code on WhatsApp
      </Button>
    </form>
  );
}

/* ---------- (2) code ---------- */

interface OtpStepProps {
  registration: RegisterRequestOtpDto;
  resendAfter: number;
  onChangeNumber: () => void;
  onRegistered: () => void;
}

function OtpStep({ registration, resendAfter, onChangeNumber, onRegistered }: OtpStepProps) {
  const requestOtp = useRequestRegisterOtp();
  const verify = useVerifyRegistration();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [alreadyRegistered, setAlreadyRegistered] = useState<string>();
  const [resendIn, setResendIn] = useState(resendAfter);
  const busy = verify.isPending;

  // Resend countdown (the backend enforces the real cooldown).
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const submit = async (otp: string) => {
    if (busy || otp.length !== OTP_LENGTH) return;
    setError(undefined);
    try {
      await verify.mutateAsync({ ...registration, code: otp }); // creates the account + signs in
      toast.success("WhatsApp verified");
      onRegistered();
    } catch (e) {
      const errorCode = getApiErrorCode(e);
      // Registered meanwhile (the code is used up) - log in instead.
      if (errorCode === API_ERROR_CODE.ALREADY_REGISTERED) {
        return setAlreadyRegistered(getApiErrorMessage(e, "This email or WhatsApp number is already registered."));
      }
      if (errorCode === API_ERROR_CODE.OTP_EXPIRED || errorCode === API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS) setCode("");
      setError(getApiErrorMessage(e, "Could not verify the code"));
    }
  };

  const resend = async () => {
    try {
      const res = await requestOtp.mutateAsync(registration);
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
          Enter the {OTP_LENGTH}-digit code sent to{" "}
          <span className="font-semibold">{formatWhatsapp(registration.whatsappNumber)}</span> on WhatsApp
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
        disabled={busy || !!alreadyRegistered}
        onChange={(v) => {
          setCode(v);
          setError(undefined);
        }}
        onComplete={submit}
      />
      {error && (
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <IconAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
      {alreadyRegistered && <AlreadyRegistered message={alreadyRegistered} />}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => submit(code)}
          disabled={busy || !!alreadyRegistered || code.length !== OTP_LENGTH}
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
