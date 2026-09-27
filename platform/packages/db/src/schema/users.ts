import { boolean, integer, pgTable, serial, text, timestamp, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { accountStatusEnum } from "./enums";

export const USERS_CONSTRAINTS = {
  UQ_EMAIL: { key: "uq_users_email", message: "A user with this email already exists" },
  UQ_PHONE: { key: "uq_users_phone", message: "A user with this phone number already exists" },
} as const;

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    isTrainer: boolean("is_trainer").notNull().default(false),
    isBuyer: boolean("is_buyer").notNull().default(false),
    email: text("email"),
    // E.164: +<country><number>, no spaces.
    phone: text("phone"),
    // bcrypt hash. Optional - auth is OTP-first.
    password: text("password"),
    // Nullable: a user that is not a trainer (or not a buyer) has no status for that side.
    trainerAccountStatus: accountStatusEnum("trainer_account_status"),
    buyerAccountStatus: accountStatusEnum("buyer_account_status"),
    // Object-storage key/URL.
    avatarUrl: text("avatar_url"),
    // --- Auth additions (not in schema.js) ---
    // Bump to invalidate every outstanding refresh token for this user.
    tokenVersion: integer("token_version").notNull().default(0),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    unique(USERS_CONSTRAINTS.UQ_EMAIL.key).on(t.email),
    unique(USERS_CONSTRAINTS.UQ_PHONE.key).on(t.phone),
  ],
);
