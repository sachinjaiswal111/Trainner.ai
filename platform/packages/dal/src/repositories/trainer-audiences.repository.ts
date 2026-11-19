import { and, eq, inArray } from "drizzle-orm";
import { trainerAudiences } from "@trainerr/db";
import type { AudienceType } from "@trainerr/enums";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_audiences = whom the trainer trains: ONE row per trainer and audience type.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_audiences" } as const;

export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<AudienceType[]> {
  return withSpan("db.trainer_audiences.listForTrainer", async () => {
    const rows = await db
      .select({ audienceType: trainerAudiences.audienceType })
      .from(trainerAudiences)
      .where(eq(trainerAudiences.trainerId, trainerId));
    return rows.map((r) => r.audienceType);
  }, ATTRS);
}

// The trainer's audiences become exactly `types`: removed ones are deleted, new ones inserted, kept
// ones untouched (their created_at is kept). Call inside the save transaction.
export async function replaceForTrainer(trainerId: number, types: AudienceType[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_audiences.replaceForTrainer", async () => {
    const current = await listForTrainer(trainerId, db);
    const removed = current.filter((t) => !types.includes(t));
    if (removed.length > 0) {
      await db.delete(trainerAudiences).where(and(eq(trainerAudiences.trainerId, trainerId), inArray(trainerAudiences.audienceType, removed)));
    }
    const added = types.filter((t) => !current.includes(t));
    if (added.length > 0) {
      await db.insert(trainerAudiences).values(added.map((audienceType) => ({ trainerId, audienceType }))).onConflictDoNothing();
    }
  }, ATTRS);
}
