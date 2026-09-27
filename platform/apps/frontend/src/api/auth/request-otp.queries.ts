import { useMutation } from "@tanstack/react-query";
import type { RequestOtpDto } from "@trainerr/types";
import { requestOtp } from "./request-otp.api";

export function useRequestOtp() {
  return useMutation({ mutationFn: (input: RequestOtpDto) => requestOtp(input).then((res) => res.data) });
}
