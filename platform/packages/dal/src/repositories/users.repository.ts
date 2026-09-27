import { eq, sql } from "drizzle-orm";
import { users } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { NewUsersRow, UsersRow } from "../rows";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "users" } as const;

// Rules (every repository):
//  - Every function is wrapped in withSpan("db.<table>.<fnName>") - span name
//    hand-typed (a generic HOF wrapper breaks .d.ts generation, TS2742).
//  - Optional trailing `db` param so callers can pass a transaction.

export async function findUserById(id: number, db: DbClient = getDb()): Promise<UsersRow | undefined> {
  return withSpan("db.users.findUserById", async () => {
    const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return row;
  }, ATTRS);
}

export async function insertUser(values: NewUsersRow, db: DbClient = getDb()): Promise<UsersRow> {
  return withSpan("db.users.insertUser", async () => {
    const [row] = await db.insert(users).values(values).returning();
    return row!;
  }, ATTRS);
}

// Sets the password hash, marks the phone verified (the OTP proved possession)
// and bumps token_version so every previously issued refresh token dies.
export async function setPasswordAndRevokeSessions(
  id: number,
  passwordHash: string,
  db: DbClient = getDb(),
): Promise<UsersRow | undefined> {
  return withSpan("db.users.setPasswordAndRevokeSessions", async () => {
    const [row] = await db
      .update(users)
      .set({
        password: passwordHash,
        phoneVerifiedAt: sql`coalesce(${users.phoneVerifiedAt}, now())`,
        tokenVersion: sql`${users.tokenVersion} + 1`,
      })
      .where(eq(users.id, id))
      .returning();
    return row;
  }, ATTRS);
}

export async function incrementTokenVersion(id: number, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.users.incrementTokenVersion", async () => {
    await db.update(users).set({ tokenVersion: sql`${users.tokenVersion} + 1` }).where(eq(users.id, id));
  }, ATTRS);
}
