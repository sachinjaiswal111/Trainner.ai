import { boolean, foreignKey, index, integer, numeric, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { audienceTypeEnum, contactTypeEnum } from "./enums";
import { enumLanguages, enumProfileLinkType, enumStreams, enumTrainingKinds, strictEnumUrlMaterialType } from "./lookups";
import { trainers } from "./trainers";

export const TRAINER_AUDIENCES_CONSTRAINTS = {
  UQ_TRAINER_AUDIENCE: { key: "uq_trainer_audiences_trainer_id_audience_type", message: "This audience is already on your list" },
} as const;

// Whom the trainer trains (step 4): ONE row per trainer and audience type. Replaces the old
// text column audience_level (schema.js) - an addition beyond schema.js (migrations 0018-0019).
export const trainerAudiences = pgTable(
  "trainer_audiences",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    audienceType: audienceTypeEnum("audience_type").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_audiences_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    unique(TRAINER_AUDIENCES_CONSTRAINTS.UQ_TRAINER_AUDIENCE.key).on(t.trainerId, t.audienceType),
    index("idx_trainer_audiences_trainer_id").on(t.trainerId),
  ],
);

export const TRAINER_TEACHING_LANGUAGES_CONSTRAINTS = {
  UQ_TRAINER_LANGUAGE: {
    key: "uq_trainer_teaching_languages_trainer_id_language_id",
    message: "This language is already on your list",
  },
} as const;

// Languages the trainer TEACHES in (step 4). No level - the row is the whole answer.
// Replaces trainer_languages_spoken / _instruction (migrations 0018-0020).
export const trainerTeachingLanguages = pgTable(
  "trainer_teaching_languages",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    languageId: integer("language_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_teaching_languages_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_teaching_languages_language_id", columns: [t.languageId], foreignColumns: [enumLanguages.id] }),
    unique(TRAINER_TEACHING_LANGUAGES_CONSTRAINTS.UQ_TRAINER_LANGUAGE.key).on(t.trainerId, t.languageId),
    index("idx_trainer_teaching_languages_trainer_id").on(t.trainerId),
    index("idx_trainer_teaching_languages_language_id").on(t.languageId),
  ],
);

export const TRAINER_TRAINING_KINDS_CONSTRAINTS = {
  UQ_TRAINER_KIND: {
    key: "uq_trainer_training_kinds_trainer_id_training_kind_id",
    message: "This training kind is already on your list",
  },
} as const;

// Kinds of training the trainer runs (step 4). Join table to enum_training_kinds.
export const trainerTrainingKinds = pgTable(
  "trainer_training_kinds",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    trainingKindId: integer("training_kind_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_training_kinds_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_training_kinds_training_kind_id", columns: [t.trainingKindId], foreignColumns: [enumTrainingKinds.id] }),
    unique(TRAINER_TRAINING_KINDS_CONSTRAINTS.UQ_TRAINER_KIND.key).on(t.trainerId, t.trainingKindId),
    index("idx_trainer_training_kinds_trainer_id").on(t.trainerId),
    index("idx_trainer_training_kinds_training_kind_id").on(t.trainingKindId),
  ],
);

export const TRAINER_STREAMS_CONSTRAINTS = {
  UQ_TRAINER_STREAM: { key: "uq_trainer_streams_trainer_id_stream_id", message: "This stream is already on your list" },
} as const;

// Streams the trainer teaches (step 4). Join table to enum_streams.
export const trainerStreams = pgTable(
  "trainer_streams",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    streamId: integer("stream_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_streams_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_streams_stream_id", columns: [t.streamId], foreignColumns: [enumStreams.id] }),
    unique(TRAINER_STREAMS_CONSTRAINTS.UQ_TRAINER_STREAM.key).on(t.trainerId, t.streamId),
    index("idx_trainer_streams_trainer_id").on(t.trainerId),
    index("idx_trainer_streams_stream_id").on(t.streamId),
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

// PRIVATE compensation - never public. Per-hour and per-day amounts + whether the trainer is
// open to negotiation (is_negotiable: addition beyond schema.js, migration 0015).
export const trainerExpectedCompensation = pgTable(
  "trainer_expected_compensation",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    perHour: numeric("per_hour"),
    perDay: numeric("per_day"),
    isNegotiable: boolean("is_negotiable").notNull().default(false),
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
