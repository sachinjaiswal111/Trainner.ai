// Row types for EVERY table (generated from @trainerr/db's schema). App-layer
// serializers type their input against the REAL row type, so a removed or
// renamed column breaks the build. Add a line when a table is added.
import type {
  adminRoles,
  admins,
  authOtps,
  strictEnumCountries,
  strictEnumStates,
  enumCities,
  enumLanguages,
  enumTrainingKinds,
  enumStreams,
  enumCompanies,
  enumDesignations,
  enumSkills,
  strictEnumSectors,
  strictEnumEmploymentTypes,
  enumDegreeTypes,
  enumFieldsOfStudy,
  enumSpecializations,
  enumInstitutions,
  enumCertifications,
  enumIssuers,
  strictEnumDeliveryModes,
  strictEnumUrlMaterialType,
  enumProfileLinkType,
  enumCompanySectors,
  trainerAvailabilitySlots,
  trainerWorkExperiences,
  trainerEducations,
  trainerCertifications,
  trainerAchievements,
  trainerTrainingsDelivered,
  trainerTrainingsDeliveredUrls,
  trainerExperienceProofs,
  trainerReferences,
  trainerAccountLogs,
  trainerVerificationLogs,
  trainerAdminCreationLogs,
  trainerTeachingLanguages,
  trainerTrainingKinds,
  trainerStreams,
  trainerAudiences,
  trainerDemoMaterials,
  trainerContactDetails,
  trainerProfileLinks,
  trainerResumeLinks,
  trainerExpectedCompensation,
  trainerStats,
  trainerSkills,
  trainerWorkSkills,
  trainerEducationalSkills,
  trainerCertificationSkills,
  trainerAchievementSkills,
  trainers,
  users,
} from "@trainerr/db";

export type AdminRolesRow = typeof adminRoles.$inferSelect;
export type NewAdminRolesRow = typeof adminRoles.$inferInsert;
export type AdminsRow = typeof admins.$inferSelect;
export type NewAdminsRow = typeof admins.$inferInsert;
export type AuthOtpsRow = typeof authOtps.$inferSelect;
export type NewAuthOtpsRow = typeof authOtps.$inferInsert;
export type StrictEnumCountriesRow = typeof strictEnumCountries.$inferSelect;
export type NewStrictEnumCountriesRow = typeof strictEnumCountries.$inferInsert;
export type StrictEnumStatesRow = typeof strictEnumStates.$inferSelect;
export type NewStrictEnumStatesRow = typeof strictEnumStates.$inferInsert;
export type EnumCitiesRow = typeof enumCities.$inferSelect;
export type NewEnumCitiesRow = typeof enumCities.$inferInsert;
export type EnumLanguagesRow = typeof enumLanguages.$inferSelect;
export type NewEnumLanguagesRow = typeof enumLanguages.$inferInsert;
export type EnumTrainingKindsRow = typeof enumTrainingKinds.$inferSelect;
export type NewEnumTrainingKindsRow = typeof enumTrainingKinds.$inferInsert;
export type EnumStreamsRow = typeof enumStreams.$inferSelect;
export type NewEnumStreamsRow = typeof enumStreams.$inferInsert;
export type EnumCompaniesRow = typeof enumCompanies.$inferSelect;
export type NewEnumCompaniesRow = typeof enumCompanies.$inferInsert;
export type EnumDesignationsRow = typeof enumDesignations.$inferSelect;
export type NewEnumDesignationsRow = typeof enumDesignations.$inferInsert;
export type EnumSkillsRow = typeof enumSkills.$inferSelect;
export type NewEnumSkillsRow = typeof enumSkills.$inferInsert;
export type StrictEnumSectorsRow = typeof strictEnumSectors.$inferSelect;
export type NewStrictEnumSectorsRow = typeof strictEnumSectors.$inferInsert;
export type StrictEnumEmploymentTypesRow = typeof strictEnumEmploymentTypes.$inferSelect;
export type NewStrictEnumEmploymentTypesRow = typeof strictEnumEmploymentTypes.$inferInsert;
export type EnumDegreeTypesRow = typeof enumDegreeTypes.$inferSelect;
export type NewEnumDegreeTypesRow = typeof enumDegreeTypes.$inferInsert;
export type EnumFieldsOfStudyRow = typeof enumFieldsOfStudy.$inferSelect;
export type NewEnumFieldsOfStudyRow = typeof enumFieldsOfStudy.$inferInsert;
export type EnumSpecializationsRow = typeof enumSpecializations.$inferSelect;
export type NewEnumSpecializationsRow = typeof enumSpecializations.$inferInsert;
export type EnumInstitutionsRow = typeof enumInstitutions.$inferSelect;
export type NewEnumInstitutionsRow = typeof enumInstitutions.$inferInsert;
export type EnumCertificationsRow = typeof enumCertifications.$inferSelect;
export type NewEnumCertificationsRow = typeof enumCertifications.$inferInsert;
export type EnumIssuersRow = typeof enumIssuers.$inferSelect;
export type NewEnumIssuersRow = typeof enumIssuers.$inferInsert;
export type StrictEnumDeliveryModesRow = typeof strictEnumDeliveryModes.$inferSelect;
export type NewStrictEnumDeliveryModesRow = typeof strictEnumDeliveryModes.$inferInsert;
export type StrictEnumUrlMaterialTypeRow = typeof strictEnumUrlMaterialType.$inferSelect;
export type NewStrictEnumUrlMaterialTypeRow = typeof strictEnumUrlMaterialType.$inferInsert;
export type EnumProfileLinkTypeRow = typeof enumProfileLinkType.$inferSelect;
export type NewEnumProfileLinkTypeRow = typeof enumProfileLinkType.$inferInsert;
export type EnumCompanySectorsRow = typeof enumCompanySectors.$inferSelect;
export type NewEnumCompanySectorsRow = typeof enumCompanySectors.$inferInsert;
export type TrainerAvailabilitySlotsRow = typeof trainerAvailabilitySlots.$inferSelect;
export type NewTrainerAvailabilitySlotsRow = typeof trainerAvailabilitySlots.$inferInsert;
export type TrainerWorkExperiencesRow = typeof trainerWorkExperiences.$inferSelect;
export type NewTrainerWorkExperiencesRow = typeof trainerWorkExperiences.$inferInsert;
export type TrainerEducationsRow = typeof trainerEducations.$inferSelect;
export type NewTrainerEducationsRow = typeof trainerEducations.$inferInsert;
export type TrainerCertificationsRow = typeof trainerCertifications.$inferSelect;
export type NewTrainerCertificationsRow = typeof trainerCertifications.$inferInsert;
export type TrainerAchievementsRow = typeof trainerAchievements.$inferSelect;
export type NewTrainerAchievementsRow = typeof trainerAchievements.$inferInsert;
export type TrainerTrainingsDeliveredRow = typeof trainerTrainingsDelivered.$inferSelect;
export type NewTrainerTrainingsDeliveredRow = typeof trainerTrainingsDelivered.$inferInsert;
export type TrainerTrainingsDeliveredUrlsRow = typeof trainerTrainingsDeliveredUrls.$inferSelect;
export type NewTrainerTrainingsDeliveredUrlsRow = typeof trainerTrainingsDeliveredUrls.$inferInsert;
export type TrainerExperienceProofsRow = typeof trainerExperienceProofs.$inferSelect;
export type NewTrainerExperienceProofsRow = typeof trainerExperienceProofs.$inferInsert;
export type TrainerReferencesRow = typeof trainerReferences.$inferSelect;
export type NewTrainerReferencesRow = typeof trainerReferences.$inferInsert;
export type TrainerAccountLogsRow = typeof trainerAccountLogs.$inferSelect;
export type NewTrainerAccountLogsRow = typeof trainerAccountLogs.$inferInsert;
export type TrainerVerificationLogsRow = typeof trainerVerificationLogs.$inferSelect;
export type NewTrainerVerificationLogsRow = typeof trainerVerificationLogs.$inferInsert;
export type TrainerAdminCreationLogsRow = typeof trainerAdminCreationLogs.$inferSelect;
export type NewTrainerAdminCreationLogsRow = typeof trainerAdminCreationLogs.$inferInsert;
export type TrainerTeachingLanguagesRow = typeof trainerTeachingLanguages.$inferSelect;
export type NewTrainerTeachingLanguagesRow = typeof trainerTeachingLanguages.$inferInsert;
export type TrainerTrainingKindsRow = typeof trainerTrainingKinds.$inferSelect;
export type NewTrainerTrainingKindsRow = typeof trainerTrainingKinds.$inferInsert;
export type TrainerStreamsRow = typeof trainerStreams.$inferSelect;
export type NewTrainerStreamsRow = typeof trainerStreams.$inferInsert;
export type TrainerAudiencesRow = typeof trainerAudiences.$inferSelect;
export type NewTrainerAudiencesRow = typeof trainerAudiences.$inferInsert;
export type TrainerDemoMaterialsRow = typeof trainerDemoMaterials.$inferSelect;
export type NewTrainerDemoMaterialsRow = typeof trainerDemoMaterials.$inferInsert;
export type TrainerContactDetailsRow = typeof trainerContactDetails.$inferSelect;
export type NewTrainerContactDetailsRow = typeof trainerContactDetails.$inferInsert;
export type TrainerProfileLinksRow = typeof trainerProfileLinks.$inferSelect;
export type NewTrainerProfileLinksRow = typeof trainerProfileLinks.$inferInsert;
export type TrainerResumeLinksRow = typeof trainerResumeLinks.$inferSelect;
export type NewTrainerResumeLinksRow = typeof trainerResumeLinks.$inferInsert;
export type TrainerExpectedCompensationRow = typeof trainerExpectedCompensation.$inferSelect;
export type NewTrainerExpectedCompensationRow = typeof trainerExpectedCompensation.$inferInsert;
export type TrainerStatsRow = typeof trainerStats.$inferSelect;
export type NewTrainerStatsRow = typeof trainerStats.$inferInsert;
export type TrainerSkillsRow = typeof trainerSkills.$inferSelect;
export type NewTrainerSkillsRow = typeof trainerSkills.$inferInsert;
export type TrainerWorkSkillsRow = typeof trainerWorkSkills.$inferSelect;
export type NewTrainerWorkSkillsRow = typeof trainerWorkSkills.$inferInsert;
export type TrainerEducationalSkillsRow = typeof trainerEducationalSkills.$inferSelect;
export type NewTrainerEducationalSkillsRow = typeof trainerEducationalSkills.$inferInsert;
export type TrainerCertificationSkillsRow = typeof trainerCertificationSkills.$inferSelect;
export type NewTrainerCertificationSkillsRow = typeof trainerCertificationSkills.$inferInsert;
export type TrainerAchievementSkillsRow = typeof trainerAchievementSkills.$inferSelect;
export type NewTrainerAchievementSkillsRow = typeof trainerAchievementSkills.$inferInsert;
export type TrainersRow = typeof trainers.$inferSelect;
export type NewTrainersRow = typeof trainers.$inferInsert;
export type UsersRow = typeof users.$inferSelect;
export type NewUsersRow = typeof users.$inferInsert;
