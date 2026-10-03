import { create } from "zustand";
import type { TrainerWhatsAppVerified } from "@trainerr/types";

// Trainer onboarding step 1 result. Memory-only, like the admin access token,
// and unrelated to the admin auth store. The token is proof for the next
// onboarding step's API - not a session.
interface TrainerVerificationState {
  whatsappNumber: string | null;
  verificationToken: string | null;
  expiresAt: number | null;
  setVerified: (result: TrainerWhatsAppVerified) => void;
  clear: () => void;
}

export const useTrainerVerificationStore = create<TrainerVerificationState>((set) => ({
  whatsappNumber: null,
  verificationToken: null,
  expiresAt: null,
  setVerified: ({ whatsappNumber, verificationToken, expiresInSeconds }) =>
    set({ whatsappNumber, verificationToken, expiresAt: Date.now() + expiresInSeconds * 1000 }),
  clear: () => set({ whatsappNumber: null, verificationToken: null, expiresAt: null }),
}));

export function isTrainerWhatsAppVerified(): boolean {
  const { verificationToken, expiresAt } = useTrainerVerificationStore.getState();
  return !!verificationToken && !!expiresAt && Date.now() < expiresAt;
}
