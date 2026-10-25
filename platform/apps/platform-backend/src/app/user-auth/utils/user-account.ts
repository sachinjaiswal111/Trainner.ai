import type { UserAuthRecord } from "@trainerr/dal";
import { ACCOUNT_STATUS } from "@trainerr/enums";
import { ForbiddenError } from "@trainerr/http";
import { USER_ROLE } from "@trainerr/permissions";
import { API_ERROR_CODE, type RegisterRole, type UserSessionInfo } from "@trainerr/types";

// The marketplace role of a users row, or null when it is neither trainer nor
// buyer (e.g. an admin-only row) - such rows can't use user login.
export function getUserRole(user: UserAuthRecord): RegisterRole | null {
  if (user.isTrainer) return USER_ROLE.TRAINER;
  if (user.isBuyer) return USER_ROLE.BUYER;
  return null;
}

// Only an ACTIVE account of that role may get a session (inactive, suspended,
// deactivated or unset are refused). Call AFTER the password/code is proven, so
// the status is never revealed to someone who doesn't own the account.
export function toUserSessionInfo(user: UserAuthRecord, role: RegisterRole): UserSessionInfo {
  const status = role === USER_ROLE.TRAINER ? user.trainerAccountStatus : user.buyerAccountStatus;
  if (status !== ACCOUNT_STATUS.ACTIVE) {
    throw new ForbiddenError("This account is not active - please contact support", API_ERROR_CODE.FORBIDDEN);
  }
  return { userId: user.id, email: user.email, whatsappNumber: user.whatsappNumber, role, onboardingStep: user.onboardingStep };
}
