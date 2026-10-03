import { foreignKey, index, integer, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import type { AdminRole } from "@trainerr/permissions";
import { timestamps } from "./_columns";
import { users } from "./users";

export const ADMIN_ROLES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_admin_roles_name", message: "An admin role with this name already exists" },
} as const;

// Lookup of role names (SUPER_ADMIN / ADMIN / VERIFIER), seeded by db:seed.
export const adminRoles = pgTable(
  "admin_roles",
  {
    id: serial("id").primaryKey(),
    name: text("name").$type<AdminRole>().notNull(),
    ...timestamps(),
  },
  (t) => [unique(ADMIN_ROLES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const ADMINS_CONSTRAINTS = {
  UQ_EMAIL: { key: "uq_admins_email", message: "An admin with this email already exists" },
  UQ_USER_ID: { key: "uq_admins_user_id", message: "This user is already an admin" },
} as const;

export const admins = pgTable(
  "admins",
  {
    id: serial("id").primaryKey(),
    // Auth addition (not in schema.js): an admin's session belongs to a users
    // row; sign-in is admins.email + an emailed OTP.
    userId: integer("user_id").notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    roleId: integer("role_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_admins_user_id", columns: [t.userId], foreignColumns: [users.id] }),
    foreignKey({ name: "fk_admins_role_id", columns: [t.roleId], foreignColumns: [adminRoles.id] }),
    unique(ADMINS_CONSTRAINTS.UQ_EMAIL.key).on(t.email),
    unique(ADMINS_CONSTRAINTS.UQ_USER_ID.key).on(t.userId),
    index("idx_admins_role_id").on(t.roleId),
  ],
);
