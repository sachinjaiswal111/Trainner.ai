import { useMutation } from "@tanstack/react-query";
import type { SetPasswordDto } from "@trainerr/types";
import { setPassword } from "./set-password.api";

export function useSetPassword() {
  return useMutation({ mutationFn: (input: SetPasswordDto) => setPassword(input).then((res) => res.data.data) });
}
