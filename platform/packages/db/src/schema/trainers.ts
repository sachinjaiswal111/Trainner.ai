import { boolean, date, foreignKey, index, integer, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { APPLICATION_STATUS, ONBOARDING_PATH } from "@trainerr/enums";
import { timestamps } from "./_columns";
import { applicationStatusEnum, genderEnum, onboardingPathEnum } from "./enums";
import { enumCities } from "./locations";
import { users } from "./users";

export const TRAINERS_CONSTRAINTS = {
  UQ_SLUG: { key: "uq_trainers_slug", message: "A trainer with this slug already exists" },
} as const;

// A trainer IS a user: user_id is both the PK and the FK. Every trainer_* child
// table references trainers.user_id through its `trainer_id` column. The
// WhatsApp number and onboarding progress live on users.
export const trainers = pgTable(
  "trainers",
  {
    userId: integer("user_id").primaryKey(),
    // Null until the profile step sets it (no name is known at resume upload).
    slug: text("slug"),
    // Deviation from schema.js (NOT NULL there): the trainers row is created at
    // resume upload, before the trainer has given a name.
    firstName: text("first_name"),
    middleName: text("middle_name"),
    lastName: text("last_name"),
    headline: text("headline"),
    // Additions beyond schema.js (Basic information): free-text bio, and the city the
    // trainer is based in (state + country come from the city; may be a PENDING city).
    about: text("about"),
    // Addition beyond schema.js (Teaching step): the one thing the trainer is known for, in a sentence.
    signatureSpecialization: text("signature_specialization"),
    cityId: integer("city_id"),
    gender: genderEnum("gender"),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    // Defaults = a self-registered trainer (user decision, 24 Oct). Sales-led /
    // admin-created trainers set them explicitly.
    onboardingPath: onboardingPathEnum("onboarding_path").notNull().default(ONBOARDING_PATH.SELF_SERVE),
    applicationStatus: applicationStatusEnum("application_status").notNull().default(APPLICATION_STATUS.SUBMITTED),
    isClaimed: boolean("is_claimed").notNull().default(false),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    isLive: boolean("is_live").notNull().default(false),
    isTrainerrsVerified: boolean("is_trainerrs_verified").notNull().default(false),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedByUserId: integer("verified_by_user_id"),
    identityVerified: boolean("identity_verified").notNull().default(false),
    createdByUserId: integer("created_by_user_id"),
    // Object-storage key.
    sourceResumeKey: text("source_resume_key"),
    ...timestamps(),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({ name: "fk_trainers_user_id", columns: [t.userId], foreignColumns: [users.id] }),
    foreignKey({ name: "fk_trainers_verified_by_user_id", columns: [t.verifiedByUserId], foreignColumns: [users.id] }),
    foreignKey({ name: "fk_trainers_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    foreignKey({ name: "fk_trainers_city_id", columns: [t.cityId], foreignColumns: [enumCities.id] }),
    unique(TRAINERS_CONSTRAINTS.UQ_SLUG.key).on(t.slug),
    index("idx_trainers_city_id").on(t.cityId),
    index("idx_trainers_verified_by_user_id").on(t.verifiedByUserId),
    index("idx_trainers_created_by_user_id").on(t.createdByUserId),
  ],
);
