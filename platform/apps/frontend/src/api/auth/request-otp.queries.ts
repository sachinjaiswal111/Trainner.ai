import { useMutation } from "@tanstack/react-query";
import type { RequestOtpDto } from "@trainerr/types";
// DUMMY until the backend is wired - then import from "./request-otp.api" instead.
import { requestOtp } from "@/dummyapi/auth/auth.dummy";

export function useRequestOtp() {
  return useMutation({ mutationFn: (input: RequestOtpDto) => requestOtp(input).then((res) => res.data) });
}
