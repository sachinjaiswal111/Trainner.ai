import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, serial, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { accountStatusEnum } from "./enums";

export const USERS_CONSTRAINTS = {
  UQ_EMAIL: { key: "uq_users_email", message: "A user with this email already exists" },
  UQ_WHATSAPP_NUMBER: { key: "uq_users_whatsapp_number", message: "A user with this WhatsApp number already exists" },
} as const;

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    isTrainer: boolean("is_trainer").notNull().default(false),
    isBuyer: boolean("is_buyer").notNull().default(false),
    email: text("email"),
    // E.164: +<country><number>, no spaces. The user's only number.
    whatsappNumber: text("whatsapp_number"),
    // argon2id hash, set at registration. Nullable: admins sign in by OTP only.
    password: text("password"),
    // Nullable: a user that is not a trainer (or not a buyer) has no status for that side.
    trainerAccountStatus: accountStatusEnum("trainer_account_status"),
    buyerAccountStatus: accountStatusEnum("buyer_account_status"),
    // Object-storage key/URL.
    avatarUrl: text("avatar_url"),
    // Single source of truth for onboarding progress: 1..7 = step to resume
    // (ONBOARDING_FIRST_STEP..ONBOARDING_STEP_COUNT in @trainerr/types),
    // 8 = completed (ONBOARDING_COMPLETED_STEP).
    onboardingStep: smallint("onboarding_step").notNull().default(1),
    // --- Auth additions (not in schema.js) ---
    // Bump to invalidate every outstanding refresh token for this user.
    tokenVersion: integer("token_version").notNull().default(0),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    unique(USERS_CONSTRAINTS.UQ_EMAIL.key).on(t.email),
    unique(USERS_CONSTRAINTS.UQ_WHATSAPP_NUMBER.key).on(t.whatsappNumber),
    check("chk_users_onboarding_step", sql`${t.onboardingStep} BETWEEN 1 AND 8`),
  ],
);
