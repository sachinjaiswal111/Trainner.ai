import { useMutation } from "@tanstack/react-query";
import type { RegisterRequestOtpDto, RegisterVerifyDto } from "@trainerr/types";
import { startSession } from "@/lib/session";
import { requestRegisterOtp, verifyRegistration } from "./register.api";

// REAL backend: POST /user/auth/register/request-otp + /verify.

export function useRequestRegisterOtp() {
  return useMutation({ mutationFn: (input: RegisterRequestOtpDto) => requestRegisterOtp(input).then((res) => res.data) });
}

// Success = signed in (cookie set). The answer has every Me field the guards
// read (userId, role, email, whatsappNumber, onboardingStep), so it seeds the
// /user/auth/me cache directly - the next step's guard sees the new step.
export function useVerifyRegistration() {
  return useMutation({
    mutationFn: (input: RegisterVerifyDto) => verifyRegistration(input).then((res) => res.data.data),
    onSuccess: startSession,
  });
}
