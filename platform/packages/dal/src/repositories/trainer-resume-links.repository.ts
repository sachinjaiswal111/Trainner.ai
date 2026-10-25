import { eq } from "drizzle-orm";
import { trainerResumeLinks } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_resume_links" } as const;

// ONE resume row per trainer for now (user decision, 24 Oct: re-upload
// overwrites): update it, or insert it the first time. Call inside a transaction
// that holds the trainer row lock (ensureTrainerForUpdate) - no unique
// constraint backs "one row per trainer".
export async function upsertCurrentResumeLink(trainerId: number, url: string, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_resume_links.upsertCurrentResumeLink", async () => {
    const updated = await db
      .update(trainerResumeLinks)
      .set({ url, isCurrent: true })
      .where(eq(trainerResumeLinks.trainerId, trainerId))
      .returning({ id: trainerResumeLinks.id });
    if (updated.length === 0) await db.insert(trainerResumeLinks).values({ trainerId, url, isCurrent: true });
  }, ATTRS);
}
