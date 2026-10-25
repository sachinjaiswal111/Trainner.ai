import { sql } from "drizzle-orm";
import { index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";
import { otpPurposeEnum } from "./enums";

// Auth addition (not in schema.js). One row per OTP sent.
// recipient = where the code went: admins.email (admin_login, lowercased) or
// an E.164 WhatsApp number (trainer_auth).
// TEMPORARY (V1, mentor decision): `code` is stored in PLAINTEXT to ease
// debugging. It is still a credential - never return or log it. Revisit
// (hash it) before production.
export const authOtps = pgTable(
  "auth_otps",
  {
    id: serial("id").primaryKey(),
    recipient: text("recipient").notNull(),
    purpose: otpPurposeEnum("purpose").notNull(),
    code: text("code").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ...createdAt(),
  },
  (t) => [
    index("idx_auth_otps_recipient_purpose_created_at").on(t.recipient, t.purpose, t.createdAt),
    // DB-level guarantee of "only the newest code is valid": at most one
    // unconsumed code per recipient + purpose, even if app-level locking is bypassed.
    uniqueIndex("one_active_otp").on(t.recipient, t.purpose).where(sql`${t.consumedAt} IS NULL`),
  ],
);
