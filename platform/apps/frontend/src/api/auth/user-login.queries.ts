import { useMutation } from "@tanstack/react-query";
import type { RequestUserOtpDto, UserOtpLoginDto, UserPasswordLoginDto } from "@trainerr/types";
import { startSession } from "@/lib/session";
// REAL backend (POST /user/auth/login/*).
import { otpLogin, passwordLogin, requestUserOtp } from "./user-login.api";

// Buyer + trainer login: WhatsApp number + password, or + WhatsApp OTP.
// Success = the backend set the session cookie; the body (UserSessionInfo - it
// has every Me field the guards read) seeds the /user/auth/me cache.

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
