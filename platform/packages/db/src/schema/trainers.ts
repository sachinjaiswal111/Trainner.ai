import { sql } from "drizzle-orm";
import { boolean, check, date, foreignKey, index, integer, pgTable, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { applicationStatusEnum, genderEnum, onboardingPathEnum, onboardingStatusEnum } from "./enums";
import { users } from "./users";

export const TRAINERS_CONSTRAINTS = {
  UQ_SLUG: { key: "uq_trainers_slug", message: "A trainer with this slug already exists" },
  UQ_WHATSAPP_NUMBER: { key: "uq_trainers_whatsapp_number", message: "A trainer with this WhatsApp number already exists" },
} as const;

// A trainer IS a user: user_id is both the PK and the FK. Every trainer_* child
// table references trainers.user_id through its `trainer_id` column.
export const trainers = pgTable(
  "trainers",
  {
    userId: integer("user_id").primaryKey(),
    slug: text("slug"),
    firstName: text("first_name").notNull(),
    middleName: text("middle_name"),
    lastName: text("last_name"),
    headline: text("headline"),
    gender: genderEnum("gender"),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    // E.164.
    whatsappNumber: text("whatsapp_number"),
    whatsappSameAsPhone: boolean("whatsapp_same_as_phone").notNull().default(false),
    onboardingPath: onboardingPathEnum("onboarding_path").notNull(),
    onboardingStatus: onboardingStatusEnum("onboarding_status").notNull().default("not_started"),
    // Single source of truth for progress (1..7 = ONBOARDING_FIRST_STEP..ONBOARDING_STEP_COUNT
    // in @trainerr/types). The last completed step is derived
    // (getLastCompletedOnboardingStep), never stored.
    currentOnboardingStep: smallint("current_onboarding_step").notNull().default(1),
    applicationStatus: applicationStatusEnum("application_status").notNull(),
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
    unique(TRAINERS_CONSTRAINTS.UQ_SLUG.key).on(t.slug),
    unique(TRAINERS_CONSTRAINTS.UQ_WHATSAPP_NUMBER.key).on(t.whatsappNumber),
    index("idx_trainers_verified_by_user_id").on(t.verifiedByUserId),
    index("idx_trainers_created_by_user_id").on(t.createdByUserId),
    check("chk_trainers_current_onboarding_step", sql`${t.currentOnboardingStep} BETWEEN 1 AND 7`),
  ],
);
