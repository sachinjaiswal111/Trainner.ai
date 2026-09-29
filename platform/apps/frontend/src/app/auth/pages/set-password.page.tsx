import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { OTP_PURPOSE, type AdminOtpPurpose } from "@trainerr/enums";
import type { SetPasswordDto } from "@trainerr/types";
import { Button, IconLoader, Input, Label, toast } from "@trainerr/ui";
import { useRequestOtp } from "@/api/auth/request-otp.queries";
import { useSetPassword } from "@/api/auth/set-password.queries";
import { homePathFor } from "@/routes/guards";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { useAuthStore } from "@/stores/auth.store";
import { getApiErrorMessage } from "@/types/api.types";
import {
  requestOtpFormSchema,
  setPasswordFormSchema,
  type RequestOtpFormValues,
  type SetPasswordFormValues,
} from "../auth.schemas";
import { AuthCard } from "../components/auth-card";
import { FieldError } from "../components/field-error";

function parsePurpose(value: string | null): AdminOtpPurpose {
  return value === OTP_PURPOSE.PASSWORD_RESET ? OTP_PURPOSE.PASSWORD_RESET : OTP_PURPOSE.PASSWORD_SET;
}

// Two steps: (1) send a WhatsApp code to the phone, (2) code + new password.
// Serves both first-time password set and password reset.
export default function SetPasswordPage() {
  const [searchParams] = useSearchParams();
  const purpose = parsePurpose(searchParams.get("purpose"));
  const navigate = useNavigate();
  const [phone, setPhone] = useState<string | null>(null);

  const requestOtpMutation = useRequestOtp();
  const setPasswordMutation = useSetPassword();

  const phoneForm = useForm<RequestOtpFormValues>({
    resolver: zodResolver(requestOtpFormSchema),
    defaultValues: { phone: searchParams.get("phone") ?? "" },
  });
  const passwordForm = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: { otp: "", password: "", confirmPassword: "" },
  });

  const sendCode = async (targetPhone: string) => {
    try {
      const res = await requestOtpMutation.mutateAsync({ phone: targetPhone, purpose });
      toast.success(res.message);
      setPhone(targetPhone);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const onRequestOtp = phoneForm.handleSubmit((values) => sendCode(values.phone));

  const onSetPassword = passwordForm.handleSubmit(async (values) => {
    if (!phone) return;
    const payload: SetPasswordDto = { phone, otp: values.otp, password: values.password };
    try {
      const session = await setPasswordMutation.mutateAsync(payload);
      useAuthStore.getState().setSession(session);
      toast.success("Password saved");
      navigate(homePathFor(session.admin.role), { replace: true });
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  });

  const isReset = purpose === OTP_PURPOSE.PASSWORD_RESET;
  const title = isReset ? "Reset your password" : "Set your password";

  if (!phone) {
    return (
      <AuthCard title={title} description="We'll send a 6-digit code to your WhatsApp.">
        <form onSubmit={onRequestOtp} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Phone number</Label>
            <Input id="phone" type="tel" placeholder="+919876543210" autoComplete="tel" {...phoneForm.register("phone")} />
            <FieldError message={phoneForm.formState.errors.phone?.message} />
          </div>
          <Button type="submit" disabled={requestOtpMutation.isPending}>
            {requestOtpMutation.isPending && <IconLoader className="animate-spin" />} Send code
          </Button>
          <Link to={ROUTE_PATHS.LOGIN} className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </form>
      </AuthCard>
    );
  }

  const { errors } = passwordForm.formState;
  return (
    <AuthCard title={title} description={`Enter the code sent to ${phone} on WhatsApp and choose a password.`}>
      <form onSubmit={onSetPassword} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="otp">Code</Label>
          <Input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} {...passwordForm.register("otp")} />
          <FieldError message={errors.otp?.message} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" autoComplete="new-password" {...passwordForm.register("password")} />
          <FieldError message={errors.password?.message} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input id="confirmPassword" type="password" autoComplete="new-password" {...passwordForm.register("confirmPassword")} />
          <FieldError message={errors.confirmPassword?.message} />
        </div>
        <Button type="submit" disabled={setPasswordMutation.isPending}>
          {setPasswordMutation.isPending && <IconLoader className="animate-spin" />} Save password
        </Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => setPhone(null)}>
            Change number
          </button>
          <button
            type="button"
            className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50"
            onClick={() => sendCode(phone)}
            disabled={requestOtpMutation.isPending}
          >
            Resend code
          </button>
        </div>
      </form>
    </AuthCard>
  );
}
