import { boolean, date, foreignKey, index, integer, numeric, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { roleCategoryEnum } from "./enums";
import { enumCities } from "./locations";
import {
  enumCertifications,
  enumCompanies,
  enumDegreeTypes,
  enumDesignations,
  enumFieldsOfStudy,
  enumInstitutions,
  enumIssuers,
  enumSpecializations,
  strictEnumDeliveryModes,
  strictEnumEmploymentTypes,
} from "./lookups";
import { trainers } from "./trainers";
import { users } from "./users";

export const trainerWorkExperiences = pgTable(
  "trainer_work_experiences",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    companyId: integer("company_id").notNull(),
    designationId: integer("designation_id").notNull(),
    roleCategory: roleCategoryEnum("role_category").notNull(),
    employmentTypeId: integer("employment_type_id").notNull(),
    cityId: integer("city_id").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    isOngoing: boolean("is_ongoing").notNull(),
    description: text("description"),
    displayOrder: integer("display_order").notNull().default(0),
    // Object-storage key/URL.
    certificateUrl: text("certificate_url"),
    isVerified: boolean("is_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_work_experiences_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_work_experiences_company_id", columns: [t.companyId], foreignColumns: [enumCompanies.id] }),
    foreignKey({ name: "fk_trainer_work_experiences_designation_id", columns: [t.designationId], foreignColumns: [enumDesignations.id] }),
    foreignKey({ name: "fk_trainer_work_experiences_employment_type_id", columns: [t.employmentTypeId], foreignColumns: [strictEnumEmploymentTypes.id] }),
    foreignKey({ name: "fk_trainer_work_experiences_city_id", columns: [t.cityId], foreignColumns: [enumCities.id] }),
    index("idx_trainer_work_experiences_trainer_id").on(t.trainerId),
    index("idx_trainer_work_experiences_company_id").on(t.companyId),
    index("idx_trainer_work_experiences_designation_id").on(t.designationId),
    index("idx_trainer_work_experiences_employment_type_id").on(t.employmentTypeId),
    index("idx_trainer_work_experiences_city_id").on(t.cityId),
  ],
);

export const trainerEducations = pgTable(
  "trainer_educations",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    degreeTypeId: integer("degree_type_id").notNull(),
    fieldOfStudyId: integer("field_of_study_id").notNull(),
    specializationId: integer("specialization_id"),
    institutionId: integer("institution_id").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    isOngoing: boolean("is_ongoing").notNull(),
    percentage: numeric("percentage"),
    displayOrder: integer("display_order").notNull().default(0),
    // Object-storage key/URL.
    certificateUrl: text("certificate_url"),
    isVerified: boolean("is_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_educations_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_educations_degree_type_id", columns: [t.degreeTypeId], foreignColumns: [enumDegreeTypes.id] }),
    foreignKey({ name: "fk_trainer_educations_field_of_study_id", columns: [t.fieldOfStudyId], foreignColumns: [enumFieldsOfStudy.id] }),
    foreignKey({ name: "fk_trainer_educations_specialization_id", columns: [t.specializationId], foreignColumns: [enumSpecializations.id] }),
    foreignKey({ name: "fk_trainer_educations_institution_id", columns: [t.institutionId], foreignColumns: [enumInstitutions.id] }),
    index("idx_trainer_educations_trainer_id").on(t.trainerId),
    index("idx_trainer_educations_degree_type_id").on(t.degreeTypeId),
    index("idx_trainer_educations_field_of_study_id").on(t.fieldOfStudyId),
    index("idx_trainer_educations_specialization_id").on(t.specializationId),
    index("idx_trainer_educations_institution_id").on(t.institutionId),
  ],
);

export const trainerCertifications = pgTable(
  "trainer_certifications",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    certificationId: integer("certification_id").notNull(),
    issuerId: integer("issuer_id").notNull(),
    issueDate: date("issue_date", { mode: "string" }).notNull(),
    expiryDate: date("expiry_date", { mode: "string" }),
    doesExpire: boolean("does_expire").notNull(),
    url: text("url"),
    isVerified: boolean("is_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_certifications_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_certifications_certification_id", columns: [t.certificationId], foreignColumns: [enumCertifications.id] }),
    foreignKey({ name: "fk_trainer_certifications_issuer_id", columns: [t.issuerId], foreignColumns: [enumIssuers.id] }),
    index("idx_trainer_certifications_trainer_id").on(t.trainerId),
    index("idx_trainer_certifications_certification_id").on(t.certificationId),
    index("idx_trainer_certifications_issuer_id").on(t.issuerId),
  ],
);

export const trainerAchievements = pgTable(
  "trainer_achievements",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    dateOfAchievement: date("date_of_achievement", { mode: "string" }),
    url: text("url"),
    isVerified: boolean("is_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_achievements_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_achievements_trainer_id").on(t.trainerId),
  ],
);

export const trainerTrainingsDelivered = pgTable(
  "trainer_trainings_delivered",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    isDeliveredAtInstitute: boolean("is_delivered_at_institute").notNull(),
    isDeliveredAtCompany: boolean("is_delivered_at_company").notNull(),
    institutionId: integer("institution_id"),
    companyId: integer("company_id"),
    title: text("title").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    isOngoing: boolean("is_ongoing").notNull(),
    modeId: integer("mode_id").notNull(),
    description: text("description"),
    numberOfStudents: integer("number_of_students").notNull(),
    isVerified: boolean("is_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_trainings_delivered_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_trainings_delivered_institution_id", columns: [t.institutionId], foreignColumns: [enumInstitutions.id] }),
    foreignKey({ name: "fk_trainer_trainings_delivered_company_id", columns: [t.companyId], foreignColumns: [enumCompanies.id] }),
    foreignKey({ name: "fk_trainer_trainings_delivered_mode_id", columns: [t.modeId], foreignColumns: [strictEnumDeliveryModes.id] }),
    index("idx_trainer_trainings_delivered_trainer_id").on(t.trainerId),
    index("idx_trainer_trainings_delivered_institution_id").on(t.institutionId),
    index("idx_trainer_trainings_delivered_company_id").on(t.companyId),
    index("idx_trainer_trainings_delivered_mode_id").on(t.modeId),
  ],
);

export const trainerTrainingsDeliveredUrls = pgTable(
  "trainer_trainings_delivered_urls",
  {
    id: serial("id").primaryKey(),
    trainingDeliveryId: integer("training_delivery_id").notNull(),
    url: text("url").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_trainings_delivered_urls_training_delivery_id", columns: [t.trainingDeliveryId], foreignColumns: [trainerTrainingsDelivered.id] }),
    index("idx_trainer_trainings_delivered_urls_training_delivery_id").on(t.trainingDeliveryId),
  ],
);

// Proof of trainer experience. At least one valid proof is required before
// submission for review.
export const trainerExperienceProofs = pgTable(
  "trainer_experience_proofs",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    proofType: text("proof_type").notNull(),
    title: text("title"),
    issuingOrganization: text("issuing_organization"),
    // Object-storage key/URL.
    url: text("url").notNull(),
    description: text("description"),
    isVerified: boolean("is_verified").notNull().default(false),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedByUserId: integer("verified_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_experience_proofs_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_experience_proofs_verified_by_user_id", columns: [t.verifiedByUserId], foreignColumns: [users.id] }),
    index("idx_trainer_experience_proofs_trainer_id").on(t.trainerId),
    index("idx_trainer_experience_proofs_verified_by_user_id").on(t.verifiedByUserId),
  ],
);

// PRIVATE references - never exposed publicly. LinkedIn is collected for the referee.
export const trainerReferences = pgTable(
  "trainer_references",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    name: text("name").notNull(),
    designation: text("designation"),
    institution: text("institution"),
    linkedinUrl: text("linkedin_url"), // private
    email: text("email"), // private
    phone: text("phone"), // private
    relationship: text("relationship"), // private
    isContactable: boolean("is_contactable").notNull(),
    verificationStatus: text("verification_status").notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_references_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_references_trainer_id").on(t.trainerId),
  ],
);
