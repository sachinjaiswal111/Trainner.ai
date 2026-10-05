import { create } from "zustand";
import { jwtDecode } from "jwt-decode";
import type { AccessTokenPayload, AdminMe, AuthSession } from "@trainerr/types";

type AuthStatus = "pending" | "authenticated" | "unauthenticated";

// The access token lives in MEMORY only. The refresh token is an httpOnly
// cookie the JS can't read - a reload rehydrates via POST /auth/refresh (main.tsx).
interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AccessTokenPayload | null;
  admin: SUPER_ADMIN | null;
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: "pending",
  accessToken: null,
  user: null,
  admin: null,
  setSession: ({ accessToken, admin }) => {
    const { userId, adminId, role } = jwtDecode<AccessTokenPayload>(accessToken);
    set({ status: "authenticated", accessToken, admin, user: { userId, adminId, role } });
  },
  clearSession: () => set({ status: "unauthenticated", accessToken: null, user: null, admin: null }),
}));
