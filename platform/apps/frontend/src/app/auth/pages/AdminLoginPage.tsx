import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { API_ERROR_CODE, OTP_LENGTH } from "@trainerr/types";
import { Button, IconLoader, Input, Label, toast } from "@trainerr/ui";
import { useLogin } from "@/api/auth/login.queries";
import { useRequestOtp } from "@/api/auth/request-otp.queries";
import { homePathFor } from "@/routes/guards";
import { useAuthStore } from "@/stores/auth.store";
import { getApiErrorCode, getApiErrorMessage } from "@/types/api.types";
import { adminEmailFormSchema, adminOtpFormSchema, type AdminEmailFormValues, type AdminOtpFormValues } from "../auth.schemas";
import { AuthCard } from "../components/auth-card";
import { FieldError } from "../components/field-error";

// Admin sign-in: (1) email -> a code is emailed, (2) code -> session.
// Admins have no password.
export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState<string | null>(null);
  const [resendInSeconds, setResendInSeconds] = useState(0);

  const requestOtpMutation = useRequestOtp();
  const loginMutation = useLogin();

  const emailForm = useForm<AdminEmailFormValues>({ resolver: zodResolver(adminEmailFormSchema), defaultValues: { email: "" } });
  const otpForm = useForm<AdminOtpFormValues>({ resolver: zodResolver(adminOtpFormSchema), defaultValues: { otp: "" } });

  // Resend countdown (the backend enforces the real cooldown).
  useEffect(() => {
    if (resendInSeconds <= 0) return;
    const id = setTimeout(() => setResendInSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendInSeconds]);

  const sendCode = async (targetEmail: string) => {
    if (requestOtpMutation.isPending) return;
    try {
      const res = await requestOtpMutation.mutateAsync({ email: targetEmail });
      toast.success(res.message);
      setResendInSeconds(res.data.resendAvailableInSeconds);
      otpForm.reset();
      setEmail(targetEmail);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not send the code"));
    }
  };

  const onRequestOtp = emailForm.handleSubmit((values) => sendCode(values.email));

  const onLogin = otpForm.handleSubmit(async (values) => {
    if (!email || loginMutation.isPending) return;
    try {
      const session = await loginMutation.mutateAsync({ email, otp: values.otp });
      useAuthStore.getState().setSession(session);
      navigate(homePathFor(session.admin.role), { replace: true });
    } catch (e) {
      const code = getApiErrorCode(e);
      if (code === API_ERROR_CODE.OTP_EXPIRED || code === API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS) otpForm.reset();
      otpForm.setError("otp", { message: getApiErrorMessage(e, "Could not verify the code") });
    }
  });

  if (!email) {
    return (
      <AuthCard title="Sign in" description="Trainerr admin console - we'll email you a sign-in code.">
        <form onSubmit={onRequestOtp} className="flex flex-col gap-4" noValidate>
          
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="you@company.com" autoComplete="email" {...emailForm.register("email")} />
            <FieldError message={emailForm.formState.errors.email?.message} />
          </div>
          <Button type="submit" disabled={requestOtpMutation.isPending}>
            {requestOtpMutation.isPending && <IconLoader className="animate-spin" />} Send code
          </Button>
        </form>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Enter the code" description={`If ${email} belongs to an admin, a code has been sent to it.`}>
      <form onSubmit={onLogin} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="otp">Code</Label>
          <Input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={OTP_LENGTH} {...otpForm.register("otp")} />
          <FieldError message={otpForm.formState.errors.otp?.message} />
        </div>
        <Button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending && <IconLoader className="animate-spin" />} Sign in
        </Button>
        <div className="flex justify-between text-sm">
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => setEmail(null)}
            disabled={loginMutation.isPending}
          >
            Change email
          </button>
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => sendCode(email)}
            disabled={requestOtpMutation.isPending || loginMutation.isPending || resendInSeconds > 0}
          >
            {resendInSeconds > 0 ? `Resend code in ${resendInSeconds}s` : "Resend code"}
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
