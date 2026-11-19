import { asc, eq, inArray } from "drizzle-orm";
import { enumTrainingKinds, trainerTrainingKinds } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { LookupRecord } from "./lookups.repository";

// trainer_training_kinds = the kinds of training the trainer runs (step 4).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_training_kinds" } as const;

export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.trainer_training_kinds.listForTrainer", async () => {
    return db
      .select({ id: enumTrainingKinds.id, name: enumTrainingKinds.name })
      .from(trainerTrainingKinds)
      .innerJoin(enumTrainingKinds, eq(enumTrainingKinds.id, trainerTrainingKinds.trainingKindId))
      .where(eq(trainerTrainingKinds.trainerId, trainerId))
      .orderBy(asc(enumTrainingKinds.normalizedName));
  }, ATTRS);
}

// The list becomes exactly `kindIds` (removed rows deleted, new ones inserted, kept ones untouched).
// Call inside the save transaction.
export async function replaceForTrainer(trainerId: number, kindIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_training_kinds.replaceForTrainer", async () => {
    const existing = await db
      .select({ id: trainerTrainingKinds.id, trainingKindId: trainerTrainingKinds.trainingKindId })
      .from(trainerTrainingKinds)
      .where(eq(trainerTrainingKinds.trainerId, trainerId));
    const staleIds = existing.filter((e) => !kindIds.includes(e.trainingKindId)).map((e) => e.id);
    if (staleIds.length > 0) await db.delete(trainerTrainingKinds).where(inArray(trainerTrainingKinds.id, staleIds));
    const have = existing.map((e) => e.trainingKindId);
    const added = kindIds.filter((id) => !have.includes(id));
    if (added.length > 0) {
      await db.insert(trainerTrainingKinds).values(added.map((trainingKindId) => ({ trainerId, trainingKindId }))).onConflictDoNothing();
    }
  }, ATTRS);
}
