import { asc, eq, inArray } from "drizzle-orm";
import { enumLanguages, trainerTeachingLanguages } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { LookupRecord } from "./lookups.repository";

// trainer_teaching_languages = the languages the trainer teaches in. No level: the row is the answer.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_teaching_languages" } as const;

export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.trainer_teaching_languages.listForTrainer", async () => {
    return db
      .select({ id: enumLanguages.id, name: enumLanguages.name })
      .from(trainerTeachingLanguages)
      .innerJoin(enumLanguages, eq(enumLanguages.id, trainerTeachingLanguages.languageId))
      .where(eq(trainerTeachingLanguages.trainerId, trainerId))
      .orderBy(asc(enumLanguages.normalizedName));
  }, ATTRS);
}

// The list becomes exactly `languageIds`: removed rows deleted, new rows inserted, kept rows untouched.
// Call inside the save transaction (the trainers row is locked there).
export async function replaceForTrainer(trainerId: number, languageIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_teaching_languages.replaceForTrainer", async () => {
    const existing = await db
      .select({ id: trainerTeachingLanguages.id, languageId: trainerTeachingLanguages.languageId })
      .from(trainerTeachingLanguages)
      .where(eq(trainerTeachingLanguages.trainerId, trainerId));
    const staleIds = existing.filter((e) => !languageIds.includes(e.languageId)).map((e) => e.id);
    if (staleIds.length > 0) await db.delete(trainerTeachingLanguages).where(inArray(trainerTeachingLanguages.id, staleIds));
    const have = existing.map((e) => e.languageId);
    const added = languageIds.filter((id) => !have.includes(id));
    if (added.length > 0) {
      await db.insert(trainerTeachingLanguages).values(added.map((languageId) => ({ trainerId, languageId }))).onConflictDoNothing();
    }
  }, ATTRS);
}
