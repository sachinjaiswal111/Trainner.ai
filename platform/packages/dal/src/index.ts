export * from "./client";
export * from "./rows";
export * as usersRepository from "./repositories/users.repository";
export * as adminsRepository from "./repositories/admins.repository";
export * as authOtpsRepository from "./repositories/auth-otps.repository";
export * as trainersRepository from "./repositories/trainers.repository";
export * as trainerResumeLinksRepository from "./repositories/trainer-resume-links.repository";
export * as trainerProfileLinksRepository from "./repositories/trainer-profile-links.repository";
export * as locationsRepository from "./repositories/locations.repository";
export * as lookupsRepository from "./repositories/lookups.repository";
export * as workExperiencesRepository from "./repositories/work-experiences.repository";
export * as trainingExperiencesRepository from "./repositories/training-experiences.repository";
export * as trainerStatsRepository from "./repositories/trainer-stats.repository";
export * as educationsRepository from "./repositories/educations.repository";
export * as certificationsRepository from "./repositories/certifications.repository";
export * as achievementsRepository from "./repositories/achievements.repository";
export * as compensationRepository from "./repositories/compensation.repository";
export * as trainerSkillsRepository from "./repositories/trainer-skills.repository";
export * as trainerAudiencesRepository from "./repositories/trainer-audiences.repository";
export * as trainerTeachingLanguagesRepository from "./repositories/trainer-teaching-languages.repository";
export * as trainerTrainingKindsRepository from "./repositories/trainer-training-kinds.repository";
export * as trainerStreamsRepository from "./repositories/trainer-streams.repository";
export type { LookupRecord, NewPendingLookup, SearchableLookup } from "./repositories/lookups.repository";
export type { TeachingSkillRecord, SkillUsageRecord } from "./repositories/trainer-skills.repository";
export type { WorkExperienceRecord, WorkExperienceValues } from "./repositories/work-experiences.repository";
export type { TrainingExperienceRecord, TrainingExperienceValues } from "./repositories/training-experiences.repository";
export type { TrainerStatsValues } from "./repositories/trainer-stats.repository";
export type { EducationRecord, EducationValues } from "./repositories/educations.repository";
export type { CertificationRecord, CertificationValues } from "./repositories/certifications.repository";
export type { AchievementRecord, AchievementValues } from "./repositories/achievements.repository";
export type { CompensationValues } from "./repositories/compensation.repository";
export type { TrainerResumeRecord, TrainerBasicInfoRecord, TrainerBasicInfoUpdate } from "./repositories/trainers.repository";
export type { StateRecord, CountryRecord, CityRecord, NewPendingCity } from "./repositories/locations.repository";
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
