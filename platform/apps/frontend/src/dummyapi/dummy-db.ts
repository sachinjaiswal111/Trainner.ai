import type { Me } from "@trainerr/types";
import { isAdminRole, USER_ROLE } from "@trainerr/permissions";

// DUMMY data for admin login only (everything else is on the real backend).

// The dummy admin OTP accepts only this code.
export const DUMMY_OTP = "123456";

type DummyAdmin = Omit<Me, "onboardingStep">;

const ADMINS: DummyAdmin[] = [{ userId: 1, role: USER_ROLE.SUPER_ADMIN, email: "admin@trainerr.ai", whatsappNumber: null }];

export function findAdminByEmail(email: string): DummyAdmin | undefined {
  return ADMINS.find((a) => isAdminRole(a.role) && a.email === email.trim().toLowerCase());
}

export const toMe = (admin: DummyAdmin): Me => ({ ...admin, onboardingStep: null });
