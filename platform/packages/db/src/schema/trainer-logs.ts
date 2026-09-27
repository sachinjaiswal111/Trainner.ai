import { foreignKey, index, integer, jsonb, pgTable, serial, text } from "drizzle-orm/pg-core";
import { createdAt } from "./_columns";
import { admins } from "./admins";
import { trainers } from "./trainers";
import { users } from "./users";

// Append-only logs (created_at only).

export const trainerAccountLogs = pgTable(
  "trainer_account_logs",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    eventType: text("event_type").notNull(),
    eventData: jsonb("event_data"),
    ...createdAt(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_account_logs_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    index("idx_trainer_account_logs_trainer_id").on(t.trainerId),
  ],
);

export const trainerVerificationLogs = pgTable(
  "trainer_verification_logs",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    verificationType: text("verification_type").notNull(),
    status: text("status").notNull(),
    notes: text("notes"),
    verifiedByUserId: integer("verified_by_user_id"),
    ...createdAt(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_verification_logs_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_verification_logs_verified_by_user_id", columns: [t.verifiedByUserId], foreignColumns: [users.id] }),
    index("idx_trainer_verification_logs_trainer_id").on(t.trainerId),
    index("idx_trainer_verification_logs_verified_by_user_id").on(t.verifiedByUserId),
  ],
);

export const trainerAdminCreationLogs = pgTable(
  "trainer_admin_creation_logs",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    adminId: integer("admin_id").notNull(),
    source: text("source").notNull(),
    ...createdAt(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_admin_creation_logs_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_admin_creation_logs_admin_id", columns: [t.adminId], foreignColumns: [admins.id] }),
    index("idx_trainer_admin_creation_logs_trainer_id").on(t.trainerId),
    index("idx_trainer_admin_creation_logs_admin_id").on(t.adminId),
  ],
);
