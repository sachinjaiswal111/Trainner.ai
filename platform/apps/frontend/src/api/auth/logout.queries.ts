import { useMutation } from "@tanstack/react-query";
// DUMMY until the backend endpoint exists - then import from "./logout.api" instead.
import { logout } from "@/dummyapi/auth/auth.dummy";
import { endSession } from "@/lib/session";

export function useLogout() {
  return useMutation({
    mutationFn: () => logout(),
    // Clear locally even if the server call fails - the user asked to leave.
    onSettled: endSession,
  });
}
