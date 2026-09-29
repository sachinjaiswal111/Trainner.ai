import { and, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { authOtps } from "@trainerr/db";
import type { OtpPurpose } from "@trainerr/enums";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { AuthOtpsRow, NewAuthOtpsRow } from "../rows";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "auth_otps" } as const;

export async function insertOtp(values: NewAuthOtpsRow, db: DbClient = getDb()): Promise<AuthOtpsRow> {
  return withSpan("db.auth_otps.insertOtp", async () => {
    const [row] = await db.insert(authOtps).values(values).returning();
    return row!;
  }, ATTRS);
}

// The most recent unconsumed OTP for this phone + purpose (expired or not -
// the caller decides, so it can report OTP_EXPIRED distinctly).
export async function findLatestUnconsumedOtp(
  phone: string,
  purpose: OtpPurpose,
  db: DbClient = getDb(),
): Promise<AuthOtpsRow | undefined> {
  return withSpan("db.auth_otps.findLatestUnconsumedOtp", async () => {
    const [row] = await db
      .select()
      .from(authOtps)
      .where(and(eq(authOtps.phone, phone), eq(authOtps.purpose, purpose), isNull(authOtps.consumedAt)))
      .orderBy(desc(authOtps.createdAt), desc(authOtps.id))
      .limit(1);
    return row;
  }, ATTRS);
}

// Atomic increment - returns the new attempt count.
export async function incrementOtpAttempts(id: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.auth_otps.incrementOtpAttempts", async () => {
    const [row] = await db
      .update(authOtps)
      .set({ attempts: sql`${authOtps.attempts} + 1` })
      .where(eq(authOtps.id, id))
      .returning({ attempts: authOtps.attempts });
    return row?.attempts ?? 0;
  }, ATTRS);
}

// Reserves one verification attempt atomically: increments only while the OTP
// is unconsumed and below `maxAttempts`. Returns the new count, or undefined
// when no attempt is left (limit hit or consumed). Concurrent guesses can
// never exceed the limit - the check and the increment are one statement.
export async function reserveOtpAttempt(id: number, maxAttempts: number, db: DbClient = getDb()): Promise<number | undefined> {
  return withSpan("db.auth_otps.reserveOtpAttempt", async () => {
    const [row] = await db
      .update(authOtps)
      .set({ attempts: sql`${authOtps.attempts} + 1` })
      .where(and(eq(authOtps.id, id), isNull(authOtps.consumedAt), lt(authOtps.attempts, maxAttempts)))
      .returning({ attempts: authOtps.attempts });
    return row?.attempts;
  }, ATTRS);
}

// Returns false if it was already consumed (a concurrent request won the race).
export async function consumeOtp(id: number, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.auth_otps.consumeOtp", async () => {
    const rows = await db
      .update(authOtps)
      .set({ consumedAt: new Date() })
      .where(and(eq(authOtps.id, id), isNull(authOtps.consumedAt)))
      .returning({ id: authOtps.id });
    return rows.length > 0;
  }, ATTRS);
}

// Invalidates every outstanding OTP for this phone + purpose (called when a
// new one is issued, so only the latest code is ever valid).
export async function consumeAllOtps(phone: string, purpose: OtpPurpose, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.auth_otps.consumeAllOtps", async () => {
    await db
      .update(authOtps)
      .set({ consumedAt: new Date() })
      .where(and(eq(authOtps.phone, phone), eq(authOtps.purpose, purpose), isNull(authOtps.consumedAt)));
  }, ATTRS);
}
