import { eq } from "drizzle-orm";
import { adminRoles, admins, users } from "@trainerr/db";
import type { AdminRole } from "@trainerr/permissions";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { AdminsRow, NewAdminsRow } from "../rows";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "admins" } as const;

// An admin joined with the users row it logs in as and its role name.
// Contains the token version - never serialize directly.
export interface AdminAuthRecord {
  adminId: number;
  userId: number;
  name: string;
  email: string;
  whatsappNumber: string | null;
  role: AdminRole;
  tokenVersion: number;
}

const authRecordColumns = {
  adminId: admins.id,
  userId: users.id,
  name: admins.name,
  email: admins.email,
  whatsappNumber: users.whatsappNumber,
  role: adminRoles.name,
  tokenVersion: users.tokenVersion,
};

// `email` must already be lowercased (emailSchema) - admins.email is stored lowercased.
export async function findAdminAuthByEmail(email: string, db: DbClient = getDb()): Promise<AdminAuthRecord | undefined> {
  return withSpan("db.admins.findAdminAuthByEmail", async () => {
    const [row] = await db
      .select(authRecordColumns)
      .from(admins)
      .innerJoin(users, eq(users.id, admins.userId))
      .innerJoin(adminRoles, eq(adminRoles.id, admins.roleId))
      .where(eq(admins.email, email))
      .limit(1);
    return row;
  }, ATTRS);
}

export async function findAdminAuthByUserId(userId: number, db: DbClient = getDb()): Promise<AdminAuthRecord | undefined> {
  return withSpan("db.admins.findAdminAuthByUserId", async () => {
    const [row] = await db
      .select(authRecordColumns)
      .from(admins)
      .innerJoin(users, eq(users.id, admins.userId))
      .innerJoin(adminRoles, eq(adminRoles.id, admins.roleId))
      .where(eq(admins.userId, userId))
      .limit(1);
    return row;
  }, ATTRS);
}

export async function findRoleIdByName(name: AdminRole, db: DbClient = getDb()): Promise<number | undefined> {
  return withSpan("db.admin_roles.findRoleIdByName", async () => {
    const [row] = await db.select({ id: adminRoles.id }).from(adminRoles).where(eq(adminRoles.name, name)).limit(1);
    return row?.id;
  }, { "db.system": "postgresql", "db.sql.table": "admin_roles" });
}

export async function insertAdmin(values: NewAdminsRow, db: DbClient = getDb()): Promise<AdminsRow> {
  return withSpan("db.admins.insertAdmin", async () => {
    const [row] = await db.insert(admins).values(values).returning();
    return row!;
  }, ATTRS);
}
