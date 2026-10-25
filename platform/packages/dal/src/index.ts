export * from "./client";
export * from "./rows";
export * as usersRepository from "./repositories/users.repository";
export * as adminsRepository from "./repositories/admins.repository";
export * as authOtpsRepository from "./repositories/auth-otps.repository";
export * as trainersRepository from "./repositories/trainers.repository";
export * as trainerResumeLinksRepository from "./repositories/trainer-resume-links.repository";
export * as trainerProfileLinksRepository from "./repositories/trainer-profile-links.repository";
export type { TrainerResumeRecord } from "./repositories/trainers.repository";
export type { AdminAuthRecord } from "./repositories/admins.repository";
export type { UserAuthRecord, UserOnboardingRecord } from "./repositories/users.repository";

// Constraint objects re-exported from dal (not db): dal is the only sanctioned
// db boundary, and services need them for assertNoUniqueViolation().
export {
  USERS_CONSTRAINTS,
  ADMINS_CONSTRAINTS,
  ADMIN_ROLES_CONSTRAINTS,
  TRAINERS_CONSTRAINTS,
} from "@trainerr/db";
