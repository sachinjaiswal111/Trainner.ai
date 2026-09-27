import { boolean, foreignKey, index, integer, numeric, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import type { AudienceLevel } from "@trainerr/enums";
import { timestamps } from "./_columns";
import { contactTypeEnum, languageProficiencyEnum } from "./enums";
import { enumLanguages, enumProfileLinkType, strictEnumUrlMaterialType } from "./lookups";
import { trainers } from "./trainers";

export const trainerLanguagesSpoken = pgTable(
  "trainer_languages_spoken",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    languageId: integer("language_id").notNull(),
    proficiencyLevel: languageProficiencyEnum("proficiency_level"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_languages_spoken_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_languages_spoken_language_id", columns: [t.languageId], foreignColumns: [enumLanguages.id] }),
    index("idx_trainer_languages_spoken_trainer_id").on(t.trainerId),
    index("idx_trainer_languages_spoken_language_id").on(t.languageId),
  ],
);

export const trainerLanguagesInstruction = pgTable(
  "trainer_languages_instruction",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    languageId: integer("language_id").notNull(),
    proficiencyLevel: languageProficiencyEnum("proficiency_level"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_languages_instruction_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_languages_instruction_language_id", columns: [t.languageId], foreignColumns: [enumLanguages.id] }),
    index("idx_trainer_languages_instruction_trainer_id").on(t.trainerId),
    index("idx_trainer_languages_instruction_language_id").on(t.languageId),
  ],
);

export const trainerAudiences = pgTable(
  "trainer_audiences",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    // Plain text in schema.js; typed at compile time only.
    audienceLevel: text("audience_level").$type<AudienceLevel>().notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_audiences_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_audiences_trainer_id").on(t.trainerId),
  ],
);

// Optional portfolio materials. A teaching sample is NOT a submission requirement.
export const trainerDemoMaterials = pgTable(
  "trainer_demo_materials",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    title: text("title").notNull(),
    // Object-storage key/URL.
    url: text("url").notNull(),
    materialTypeId: integer("material_type_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_demo_materials_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_demo_materials_material_type_id", columns: [t.materialTypeId], foreignColumns: [strictEnumUrlMaterialType.id] }),
    index("idx_trainer_demo_materials_trainer_id").on(t.trainerId),
    index("idx_trainer_demo_materials_material_type_id").on(t.materialTypeId),
  ],
);

// PRIVATE contact information - never public.
export const trainerContactDetails = pgTable(
  "trainer_contact_details",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    type: contactTypeEnum("type").notNull(),
    value: text("value").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_contact_details_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_contact_details_trainer_id").on(t.trainerId),
  ],
);

export const trainerProfileLinks = pgTable(
  "trainer_profile_links",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    url: text("url").notNull(),
    profileLinkTypeId: integer("profile_link_type_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_profile_links_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_profile_links_profile_link_type_id", columns: [t.profileLinkTypeId], foreignColumns: [enumProfileLinkType.id] }),
    index("idx_trainer_profile_links_trainer_id").on(t.trainerId),
    index("idx_trainer_profile_links_profile_link_type_id").on(t.profileLinkTypeId),
  ],
);

export const trainerResumeLinks = pgTable(
  "trainer_resume_links",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    // Object-storage key/URL.
    url: text("url").notNull(),
    isCurrent: boolean("is_current").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_resume_links_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_resume_links_trainer_id").on(t.trainerId),
  ],
);

export const TRAINER_EXPECTED_COMPENSATION_CONSTRAINTS = {
  UQ_TRAINER_ID: { key: "uq_trainer_expected_compensation_trainer_id", message: "Compensation already exists for this trainer" },
} as const;

// PRIVATE compensation - never public. ONLY per-hour and per-day are stored.
export const trainerExpectedCompensation = pgTable(
  "trainer_expected_compensation",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    perHour: numeric("per_hour"),
    perDay: numeric("per_day"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_expected_compensation_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    unique(TRAINER_EXPECTED_COMPENSATION_CONSTRAINTS.UQ_TRAINER_ID.key).on(t.trainerId),
  ],
);

export const TRAINER_STATS_CONSTRAINTS = {
  UQ_TRAINER_ID: { key: "uq_trainer_stats_trainer_id", message: "Stats already exist for this trainer" },
} as const;

export const trainerStats = pgTable(
  "trainer_stats",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    // Self-declared raw numbers.
    totalSessionsDelivered: integer("total_sessions_delivered"),
    totalStudentsTrained: integer("total_students_trained"),
    statsVerified: boolean("stats_verified").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_stats_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    unique(TRAINER_STATS_CONSTRAINTS.UQ_TRAINER_ID.key).on(t.trainerId),
  ],
);
