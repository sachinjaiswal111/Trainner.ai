import { eq } from "drizzle-orm";
import { trainerStats } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_stats: ONE row per trainer (uq_trainer_stats_trainer_id) with the self-declared totals.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_stats" } as const;

export interface TrainerStatsValues {
  totalSessionsDelivered: number | null;
  totalStudentsTrained: number | null;
}

// undefined when nothing was saved yet.
export async function findForTrainer(trainerId: number, db: DbClient = getDb()): Promise<TrainerStatsValues | undefined> {
  return withSpan("db.trainer_stats.findForTrainer", async () => {
    const [row] = await db
      .select({ totalSessionsDelivered: trainerStats.totalSessionsDelivered, totalStudentsTrained: trainerStats.totalStudentsTrained })
      .from(trainerStats)
      .where(eq(trainerStats.trainerId, trainerId))
      .limit(1);
    return row;
  }, ATTRS);
}

// Insert or replace; stats_verified is reset (the numbers changed after any check).
// The trainers row must exist (FK).
export async function upsertForTrainer(trainerId: number, values: TrainerStatsValues, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_stats.upsertForTrainer", async () => {
    await db
      .insert(trainerStats)
      .values({ ...values, trainerId, statsVerified: false })
      .onConflictDoUpdate({ target: trainerStats.trainerId, set: { ...values, statsVerified: false } });
  }, ATTRS);
}
