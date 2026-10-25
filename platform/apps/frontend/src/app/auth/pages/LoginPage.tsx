import { useEffect, useState, type ChangeEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { API_ERROR_CODE, OTP_LENGTH, type Me } from "@trainerr/types";
import { Button, IconAlert, IconLoader, Input, cn, toast } from "@trainerr/ui";
import { useOtpLogin, usePasswordLogin, useRequestUserOtp } from "@/api/auth/user-login.queries";
import { FormField } from "@/app/trainer-onboarding/components/FormField";
import { BTN_PRIMARY, BTN_SECONDARY, INPUT } from "@/app/trainer-onboarding/components/onboarding.styles";
import { OtpInput } from "@/components/OtpInput";
import { PasswordInput } from "@/components/PasswordInput";
import { INDIA_DIAL_CODE, formatWhatsapp, onlyMobileDigits, toE164 } from "@/lib/phone";
import { homePathFor } from "@/routes/guards";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { getApiErrorCode, getApiErrorMessage, getOtpCooldownSeconds } from "@/types/api.types";
import {
  userOtpRequestFormSchema,
  userPasswordLoginFormSchema,
  type UserOtpRequestFormValues,
  type UserPasswordLoginFormValues,
} from "../auth.schemas";

type Mode = "password" | "otp";

// Buyer + trainer login: WhatsApp number + password (default), or "Use OTP to log in"
// (number -> code on WhatsApp). Success -> the account's home (role / onboarding step).
// Admins log in at /admin-login (email + OTP).
export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("password");
  const [mobile, setMobile] = useState(""); // kept when switching modes

  const onSignedIn = (me: Me) => navigate(homePathFor(me), { replace: true });

  return (
    <div className="flex min-h-dvh flex-col bg-surface text-ink">
      <header className="border-b border-outline/40">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center px-4 sm:px-5">
          <Link to={ROUTE_PATHS.ROOT} aria-label="Trainerrs.ai home" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-deep font-extrabold text-white">T</span>
            <span className="text-lg font-extrabold tracking-tight text-ink">
              Trainerrs<span className="text-brand-deep">.ai</span>
            </span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:py-12">
        <div className="w-full max-w-md">
          <section className="rounded-2xl border border-outline/30 bg-white p-5 shadow-premium sm:p-7">
            <h1 className="text-2xl font-bold tracking-tight text-ink">Log in</h1>
            <p className="mt-1 text-sm text-ink-soft">
              {mode === "password" ? "With your WhatsApp number and password." : "We'll send a one-time code to your WhatsApp."}
            </p>

            <div className="mt-6">
              {mode === "password" ? (
                <PasswordForm mobile={mobile} onMobile={setMobile} onSignedIn={onSignedIn} />
              ) : (
                <OtpForm mobile={mobile} onMobile={setMobile} onSignedIn={onSignedIn} />
              )}
            </div>

            <div className="my-5 flex items-center gap-3 text-xs text-ink-soft">
              <span className="h-px flex-1 bg-outline/50" /> or <span className="h-px flex-1 bg-outline/50" />
            </div>
            <Button
              type="button"
              variant="outline"
              className={cn(BTN_SECONDARY, "w-full")}
              onClick={() => setMode(mode === "password" ? "otp" : "password")}
            >
              {mode === "password" ? "Use OTP to log in" : "Use password instead"}
            </Button>
          </section>

          <p className="mt-5 text-center text-sm text-ink-soft">
            New trainer?{" "}
            <Link to={ROUTE_PATHS.TRAINER_ONBOARDING} className="font-semibold text-brand hover:underline">
              Register here
            </Link>
          </p>
          <p className="mt-2 text-center text-xs text-ink-soft">
            Admin?{" "}
            <Link to={ROUTE_PATHS.ADMIN_LOGIN} className="hover:text-brand hover:underline">
              Sign in with email
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

interface ModeFormProps {
  mobile: string;
  onMobile: (mobile: string) => void;
  onSignedIn: (me: Me) => void;
}

// +91 prefix + 10-digit number, shared by both modes.
function MobileInput({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="inline-flex shrink-0 items-center rounded-lg border border-outline/60 bg-surface-low px-3 text-sm text-ink">
        🇮🇳 {INDIA_DIAL_CODE}
      </span>
      {children}
    </div>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <IconAlert className="size-4 shrink-0" />
      {message}
    </p>
  );
}

/* ---------- number + password ---------- */

function PasswordForm({ mobile, onMobile, onSignedIn }: ModeFormProps) {
  const login = usePasswordLogin();
  const [error, setError] = useState<string>();
  const form = useForm<UserPasswordLoginFormValues>({
    resolver: zodResolver(userPasswordLoginFormSchema),
    defaultValues: { mobile, password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(undefined);
    try {
      onSignedIn(await login.mutateAsync({ whatsappNumber: toE164(values.mobile), password: values.password }));
    } catch (e) {
      form.resetField("password");
      setError(getApiErrorMessage(e, "Could not log you in"));
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField htmlFor="mobile" label="WhatsApp number" error={errors.mobile?.message}>
        <MobileInput>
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
                onMobile(e.target.value);
              },
            })}
          />
        </MobileInput>
      </FormField>
      <FormField htmlFor="password" label="Password" error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          className={INPUT}
          {...form.register("password")}
        />
      </FormField>
      <FormError message={error} />
      <Button type="submit" disabled={login.isPending} className={cn(BTN_PRIMARY, "w-full")}>
        {login.isPending && <IconLoader className="animate-spin" />} Log in
      </Button>
    </form>
  );
}

/* ---------- number -> WhatsApp code ---------- */

function OtpForm({ mobile, onMobile, onSignedIn }: ModeFormProps) {
  const requestOtp = useRequestUserOtp();
  const login = useOtpLogin();
  const [sentTo, setSentTo] = useState<string | null>(null); // E.164
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [resendIn, setResendIn] = useState(0);
  const form = useForm<UserOtpRequestFormValues>({
    resolver: zodResolver(userOtpRequestFormSchema),
    defaultValues: { mobile },
  });
  const { errors } = form.formState;

  // Resend countdown (the backend enforces the real cooldown).
  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const send = async (whatsappNumber: string) => {
    setError(undefined);
    try {
      const res = await requestOtp.mutateAsync({ whatsappNumber });
      toast.success(res.message);
      setResendIn(res.data.resendAvailableInSeconds);
    } catch (e) {
      // A code was sent recently and is still valid - let them enter it.
      const wait = getOtpCooldownSeconds(e);
      if (wait === undefined) return setError(getApiErrorMessage(e, "Could not send the code"));
      setResendIn(wait);
    }
    setCode("");
    setSentTo(whatsappNumber);
  };

  const verify = async (otp: string) => {
    if (!sentTo || login.isPending || otp.length !== OTP_LENGTH) return;
    setError(undefined);
    try {
      onSignedIn(await login.mutateAsync({ whatsappNumber: sentTo, code: otp }));
    } catch (e) {
      const errorCode = getApiErrorCode(e);
      if (errorCode === API_ERROR_CODE.OTP_EXPIRED || errorCode === API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS) setCode("");
      setError(getApiErrorMessage(e, "Could not verify the code"));
    }
  };

  if (!sentTo) {
    return (
      <form onSubmit={form.handleSubmit((v) => send(toE164(v.mobile)))} className="space-y-4" noValidate>
        <FormField htmlFor="otp-mobile" label="WhatsApp number" error={errors.mobile?.message}>
          <MobileInput>
            <Input
              id="otp-mobile"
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
                  onMobile(e.target.value);
                },
              })}
            />
          </MobileInput>
        </FormField>
        <FormError message={error} />
        <Button type="submit" disabled={requestOtp.isPending} className={cn(BTN_PRIMARY, "w-full")}>
          {requestOtp.isPending && <IconLoader className="animate-spin" />} Send code on WhatsApp
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-ink">
          Enter the {OTP_LENGTH}-digit code sent to <span className="font-semibold">{formatWhatsapp(sentTo)}</span> on
          WhatsApp
        </p>
        <button
          type="button"
          onClick={() => {
            setSentTo(null);
            setError(undefined);
          }}
          disabled={login.isPending}
          className="mt-0.5 text-xs font-semibold text-brand hover:underline disabled:opacity-50"
        >
          Change number
        </button>
      </div>
      <OtpInput
        value={code}
        autoFocus
        invalid={!!error}
        disabled={login.isPending}
        onChange={(v) => {
          setCode(v);
          setError(undefined);
        }}
        onComplete={verify}
      />
      <FormError message={error} />
      <Button
        type="button"
        onClick={() => verify(code)}
        disabled={login.isPending || code.length !== OTP_LENGTH}
        className={cn(BTN_PRIMARY, "w-full")}
      >
        {login.isPending && <IconLoader className="animate-spin" />} Log in
      </Button>
      <p className="text-center text-xs text-ink-soft">
        {resendIn > 0 ? (
          `Resend code in ${resendIn}s`
        ) : (
          <button
            type="button"
            onClick={() => send(sentTo)}
            disabled={requestOtp.isPending || login.isPending}
            className="font-semibold text-brand hover:underline disabled:opacity-50"
          >
            Resend code
          </button>
        )}
      </p>
    </div>
  );
}
