import { useMutation } from "@tanstack/react-query";
import type { RequestTrainerOtpDto } from "@trainerr/types";
import { requestTrainerOtp } from "./request-trainer-otp.api";

export function useRequestTrainerOtp() {
  return useMutation({ mutationFn: (input: RequestTrainerOtpDto) => requestTrainerOtp(input).then((res) => res.data) });
}
