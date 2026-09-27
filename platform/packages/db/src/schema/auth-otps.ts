import { index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";
import { otpPurposeEnum } from "./enums";

// Auth addition (not in schema.js). One row per OTP sent over WhatsApp.
// Only the hash is stored - the code itself is a credential.
export const authOtps = pgTable(
  "auth_otps",
  {
    id: serial("id").primaryKey(),
    phone: text("phone").notNull(),
    purpose: otpPurposeEnum("purpose").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ...createdAt(),
  },
  (t) => [index("idx_auth_otps_phone_purpose_created_at").on(t.phone, t.purpose, t.createdAt)],
);
