import { eq } from "drizzle-orm";
import { trainers } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainers" } as const;

export interface TrainerResumeRecord {
  userId: number;
  sourceResumeKey: string | null;
}

// Creates the trainers row for `userId` if missing (column defaults: self_serve,
// submitted; name/slug null), then LOCKS it (SELECT ... FOR UPDATE) until the
// transaction ends, so concurrent writes for the same trainer run one after
// another. Must be called with a transaction `db`.
export async function ensureTrainerForUpdate(userId: number, db: DbClient = getDb()): Promise<TrainerResumeRecord> {
  return withSpan("db.trainers.ensureTrainerForUpdate", async () => {
    await db.insert(trainers).values({ userId }).onConflictDoNothing({ target: trainers.userId });
    const [row] = await db
      .select({ userId: trainers.userId, sourceResumeKey: trainers.sourceResumeKey })
      .from(trainers)
      .where(eq(trainers.userId, userId))
      .for("update");
    return row!;
  }, ATTRS);
}

// Read-only: the stored resume key, or undefined when there is no trainers row yet.
export async function findSourceResumeKey(userId: number, db: DbClient = getDb()): Promise<string | null | undefined> {
  return withSpan("db.trainers.findSourceResumeKey", async () => {
    const [row] = await db
      .select({ sourceResumeKey: trainers.sourceResumeKey })
      .from(trainers)
      .where(eq(trainers.userId, userId))
      .limit(1);
    return row?.sourceResumeKey;
  }, ATTRS);
}

export async function setSourceResumeKey(userId: number, key: string, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainers.setSourceResumeKey", async () => {
    await db.update(trainers).set({ sourceResumeKey: key }).where(eq(trainers.userId, userId));
  }, ATTRS);
}
