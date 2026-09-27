import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { OTP_PURPOSE } from "@trainerr/enums";
import { API_ERROR_CODE, type LoginDto } from "@trainerr/types";
import { Button, IconLoader, Input, Label, toast } from "@trainerr/ui";
import { useLogin } from "@/api/auth/login.queries";
import { homePathFor } from "@/routes/guards";
import { ROUTE_PATHS } from "@/routes/route-paths";
import { useAuthStore } from "@/stores/auth.store";
import { getApiErrorCode, getApiErrorMessage } from "@/types/api.types";
import { loginFormSchema, type LoginFormValues } from "../auth.schemas";
import { AuthCard } from "../components/auth-card";
import { FieldError } from "../components/field-error";

export default function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { phone: "", password: "" },
  });
  const { errors } = form.formState;
  const phone = useWatch({ control: form.control, name: "phone" });

  const onSubmit = form.handleSubmit(async (values) => {
    const payload: LoginDto = { phone: values.phone, password: values.password };
    try {
      const session = await loginMutation.mutateAsync(payload);
      useAuthStore.getState().setSession(session);
      navigate(homePathFor(session.admin.role), { replace: true });
    } catch (e) {
      if (getApiErrorCode(e) === API_ERROR_CODE.AUTH_PASSWORD_NOT_SET) {
        toast.info("Verify your phone on WhatsApp to set a password");
        navigate(ROUTE_PATHS.setPassword({ purpose: OTP_PURPOSE.PASSWORD_SET, phone: values.phone }));
        return;
      }
      toast.error(getApiErrorMessage(e));
    }
  });

  return (
    <AuthCard title="Sign in" description="Trainerr admin console">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">Phone number</Label>
          <Input id="phone" type="tel" placeholder="+919876543210" autoComplete="tel" {...form.register("phone")} />
          <FieldError message={errors.phone?.message} />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              to={ROUTE_PATHS.setPassword({ purpose: OTP_PURPOSE.PASSWORD_RESET, phone: phone || undefined })}
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" {...form.register("password")} />
          <FieldError message={errors.password?.message} />
        </div>
        <Button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending && <IconLoader className="animate-spin" />} Sign in
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          First time here?{" "}
          <Link
            to={ROUTE_PATHS.setPassword({ purpose: OTP_PURPOSE.PASSWORD_SET, phone: phone || undefined })}
            className="text-foreground underline-offset-4 hover:underline"
          >
            Set your password
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
