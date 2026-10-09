import { useMutation } from "@tanstack/react-query";
import type { RequestTrainerOtpDto } from "@trainerr/types";
// DUMMY until the backend is wired - then import from "./request-trainer-otp.api" instead.
import { requestTrainerOtp } from "@/dummyapi/trainer-verification/trainer-otp.dummy";

export function useRequestTrainerOtp() {
  return useMutation({ mutationFn: (input: RequestTrainerOtpDto) => requestTrainerOtp(input).then((res) => res.data) });
}
