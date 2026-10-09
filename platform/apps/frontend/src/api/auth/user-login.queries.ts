import { useMutation } from "@tanstack/react-query";
import type { RequestUserOtpDto, UserOtpLoginDto, UserPasswordLoginDto } from "@trainerr/types";
// DUMMY until the backend endpoints exist - then import from "./user-login.api" instead.
import { otpLogin, passwordLogin, requestUserOtp } from "@/dummyapi/auth/user-login.dummy";
import { startSession } from "@/lib/session";

// Buyer + trainer login: WhatsApp number + password, or + WhatsApp OTP.
// Success = the backend set the session cookie; the body (Me) seeds /auth/me.

export function usePasswordLogin() {
  return useMutation({
    mutationFn: (input: UserPasswordLoginDto) => passwordLogin(input).then((res) => res.data.data),
    onSuccess: startSession,
  });
}

export function useRequestUserOtp() {
  return useMutation({ mutationFn: (input: RequestUserOtpDto) => requestUserOtp(input).then((res) => res.data) });
}

export function useOtpLogin() {
  return useMutation({
    mutationFn: (input: UserOtpLoginDto) => otpLogin(input).then((res) => res.data.data),
    onSuccess: startSession,
  });
}
