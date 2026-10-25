import { useMutation } from "@tanstack/react-query";
import { endSession } from "@/lib/session";
// REAL backend (POST /user/auth/logout).
import { logout } from "./logout.api";

export function useLogout() {
  return useMutation({
    mutationFn: () => logout(),
    // Clear locally even if the server call fails - the user asked to leave.
    onSettled: endSession,
  });
}
