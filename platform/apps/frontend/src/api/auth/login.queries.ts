import { useMutation } from "@tanstack/react-query";
import type { LoginDto } from "@trainerr/types";
import { login } from "./login.api";

export function useLogin() {
  return useMutation({ mutationFn: (input: LoginDto) => login(input).then((res) => res.data.data) });
}
