import { useMutation } from "@tanstack/react-query";
import type { AdminLoginDto } from "@trainerr/types";
// DUMMY until the backend endpoint exists - then import from "./login.api" instead.
import { login } from "@/dummyapi/auth/auth.dummy";
import { startSession } from "@/lib/session";

export function useLogin() {
  return useMutation({
    mutationFn: (input: AdminLoginDto) => login(input).then((res) => res.data.data),
    onSuccess: startSession,
  });
}
