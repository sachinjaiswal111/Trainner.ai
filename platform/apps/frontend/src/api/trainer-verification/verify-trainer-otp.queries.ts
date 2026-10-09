import { useMutation } from "@tanstack/react-query";
import type { VerifyTrainerOtpDto } from "@trainerr/types";
// DUMMY until the backend endpoint signs the trainer in - then import from "./verify-trainer-otp.api".
import { verifyTrainerOtp } from "@/dummyapi/trainer-verification/trainer-otp.dummy";
import { startSession } from "@/lib/session";

// Verifying the WhatsApp code signs the trainer in (role TRAINER).
export function useVerifyTrainerOtp() {
  return useMutation({
    mutationFn: (input: VerifyTrainerOtpDto) => verifyTrainerOtp(input).then((res) => res.data.data),
    onSuccess: startSession,
  });
}
