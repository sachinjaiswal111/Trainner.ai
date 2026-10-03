import { useMutation } from "@tanstack/react-query";
import type { VerifyTrainerOtpDto } from "@trainerr/types";
import { verifyTrainerOtp } from "./verify-trainer-otp.api";

export function useVerifyTrainerOtp() {
  return useMutation({ mutationFn: (input: VerifyTrainerOtpDto) => verifyTrainerOtp(input).then((res) => res.data.data) });
}
