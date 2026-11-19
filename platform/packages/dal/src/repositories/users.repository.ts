import { eq, or, sql } from "drizzle-orm";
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

export interface UserOnboardingRecord {
  id: number;
  isTrainer: boolean;
  onboardingStep: number;
}

// `whatsappNumber` is E.164 (users.whatsapp_number, unique).
export async function findUserOnboardingByWhatsappNumber(
  whatsappNumber: string,
  db: DbClient = getDb(),
): Promise<UserOnboardingRecord | undefined> {
  return withSpan("db.users.findUserOnboardingByWhatsappNumber", async () => {
    const [row] = await db
      .select({ id: users.id, isTrainer: users.isTrainer, onboardingStep: users.onboardingStep })
      .from(users)
      .where(eq(users.whatsappNumber, whatsappNumber))
      .limit(1);
    return row;
  }, ATTRS);
}

export interface UserAuthRecord {
  id: number;
  email: string | null;
  // E.164 - the number the row was found by.
  whatsappNumber: string;
  // argon2id hash; null = no password set (OTP login only).
  password: string | null;
  isTrainer: boolean;
  isBuyer: boolean;
  trainerAccountStatus: UsersRow["trainerAccountStatus"];
  buyerAccountStatus: UsersRow["buyerAccountStatus"];
  onboardingStep: number;
}

// User login lookup by the E.164 number (users.whatsapp_number, unique).
export async function findUserAuthByWhatsappNumber(
  whatsappNumber: string,
  db: DbClient = getDb(),
): Promise<UserAuthRecord | undefined> {
  return withSpan("db.users.findUserAuthByWhatsappNumber", async () => {
    const [row] = await db
      .select({
        id: users.id,
        email: users.email,
        password: users.password,
        isTrainer: users.isTrainer,
        isBuyer: users.isBuyer,
        trainerAccountStatus: users.trainerAccountStatus,
        buyerAccountStatus: users.buyerAccountStatus,
        onboardingStep: users.onboardingStep,
      })
      .from(users)
      .where(eq(users.whatsappNumber, whatsappNumber))
      .limit(1);
    // Matched by equality, so the stored number IS the argument (avoids the nullable column type).
    return row && { ...row, whatsappNumber };
  }, ATTRS);
}

// Registration pre-check (friendly "already registered" before an OTP is sent).
// NOT the guarantee - uq_users_email / uq_users_whatsapp_number still decide at insert.
export async function existsUserByEmailOrWhatsappNumber(
  email: string,
  whatsappNumber: string,
  db: DbClient = getDb(),
): Promise<boolean> {
  return withSpan("db.users.existsUserByEmailOrWhatsappNumber", async () => {
    const [row] = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, email), eq(users.whatsappNumber, whatsappNumber)))
      .limit(1);
    return row !== undefined;
  }, ATTRS);
}

export async function insertUser(values: NewUsersRow, db: DbClient = getDb()): Promise<UsersRow> {
  return withSpan("db.users.insertUser", async () => {
    const [row] = await db.insert(users).values(values).returning();
    return row!;
  }, ATTRS);
}

// Moves users.onboarding_step FORWARD to `step` - never back (GREATEST keeps a
// user who is already past it where they are, e.g. re-uploading a resume later).
// Returns the resulting step (the session token carries it and is re-issued).
export async function advanceOnboardingStep(userId: number, step: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.users.advanceOnboardingStep", async () => {
    const [row] = await db
      .update(users)
      .set({ onboardingStep: sql`GREATEST(${users.onboardingStep}, ${step})` })
      .where(eq(users.id, userId))
      .returning({ onboardingStep: users.onboardingStep });
    return row!.onboardingStep;
  }, ATTRS);
}

export async function incrementTokenVersion(id: number, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.users.incrementTokenVersion", async () => {
    await db.update(users).set({ tokenVersion: sql`${users.tokenVersion} + 1` }).where(eq(users.id, id));
  }, ATTRS);
}

// users.avatar_url holds the object-storage KEY of the profile photo (null = none).
export async function findAvatarKey(userId: number, db: DbClient = getDb()): Promise<string | null> {
  return withSpan("db.users.findAvatarKey", async () => {
    const [row] = await db.select({ avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, userId)).limit(1);
    return row?.avatarUrl ?? null;
  }, ATTRS);
}

export async function setAvatarKey(userId: number, key: string, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.users.setAvatarKey", async () => {
    await db.update(users).set({ avatarUrl: key }).where(eq(users.id, userId));
  }, ATTRS);
}
