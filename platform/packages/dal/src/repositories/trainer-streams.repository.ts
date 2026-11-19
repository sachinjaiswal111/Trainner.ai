import { asc, eq, inArray } from "drizzle-orm";
import { enumStreams, trainerStreams } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { LookupRecord } from "./lookups.repository";

// trainer_streams = the streams the trainer teaches (step 4).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_streams" } as const;

export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.trainer_streams.listForTrainer", async () => {
    return db
      .select({ id: enumStreams.id, name: enumStreams.name })
      .from(trainerStreams)
      .innerJoin(enumStreams, eq(enumStreams.id, trainerStreams.streamId))
      .where(eq(trainerStreams.trainerId, trainerId))
      .orderBy(asc(enumStreams.normalizedName));
  }, ATTRS);
}

// The list becomes exactly `streamIds` (removed rows deleted, new ones inserted, kept ones untouched).
// Call inside the save transaction.
export async function replaceForTrainer(trainerId: number, streamIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_streams.replaceForTrainer", async () => {
    const existing = await db
      .select({ id: trainerStreams.id, streamId: trainerStreams.streamId })
      .from(trainerStreams)
      .where(eq(trainerStreams.trainerId, trainerId));
    const staleIds = existing.filter((e) => !streamIds.includes(e.streamId)).map((e) => e.id);
    if (staleIds.length > 0) await db.delete(trainerStreams).where(inArray(trainerStreams.id, staleIds));
    const have = existing.map((e) => e.streamId);
    const added = streamIds.filter((id) => !have.includes(id));
    if (added.length > 0) {
      await db.insert(trainerStreams).values(added.map((streamId) => ({ trainerId, streamId }))).onConflictDoNothing();
    }
  }, ATTRS);
}
