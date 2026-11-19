import { eq } from "drizzle-orm";
import { trainerExpectedCompensation } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_expected_compensation: ONE PRIVATE row per trainer (uq_trainer_expected_compensation_trainer_id).
// Only the trainer's own session may read it - never expose it in a public/buyer query.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_expected_compensation" } as const;

export interface CompensationValues {
  perHour: string | null; // numeric -> string
  perDay: string | null;
  isNegotiable: boolean;
}

// undefined when nothing is saved.
export async function findForTrainer(trainerId: number, db: DbClient = getDb()): Promise<CompensationValues | undefined> {
  return withSpan("db.trainer_expected_compensation.findForTrainer", async () => {
    const [row] = await db
      .select({
        perHour: trainerExpectedCompensation.perHour,
        perDay: trainerExpectedCompensation.perDay,
        isNegotiable: trainerExpectedCompensation.isNegotiable,
      })
      .from(trainerExpectedCompensation)
      .where(eq(trainerExpectedCompensation.trainerId, trainerId))
      .limit(1);
    return row;
  }, ATTRS);
}

// Insert or replace. The trainers row must exist (FK).
export async function upsertForTrainer(trainerId: number, values: CompensationValues, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_expected_compensation.upsertForTrainer", async () => {
    await db
      .insert(trainerExpectedCompensation)
      .values({ ...values, trainerId })
      .onConflictDoUpdate({ target: trainerExpectedCompensation.trainerId, set: values });
  }, ATTRS);
}

// Everything cleared -> no row (a missing row = "not given").
export async function deleteForTrainer(trainerId: number, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_expected_compensation.deleteForTrainer", async () => {
    await db.delete(trainerExpectedCompensation).where(eq(trainerExpectedCompensation.trainerId, trainerId));
  }, ATTRS);
}
