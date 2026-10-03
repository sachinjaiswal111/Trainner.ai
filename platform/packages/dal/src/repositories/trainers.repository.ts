import { eq } from "drizzle-orm";
import { trainers } from "@trainerr/db";
import type { OnboardingStatus } from "@trainerr/enums";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainers" } as const;

export interface TrainerOnboardingRecord {
  userId: number;
  onboardingStatus: OnboardingStatus;
  currentOnboardingStep: number;
}

// `whatsappNumber` is E.164 (trainers.whatsapp_number, unique).
export async function findTrainerOnboardingByWhatsappNumber(
  whatsappNumber: string,
  db: DbClient = getDb(),
): Promise<TrainerOnboardingRecord | undefined> {
  return withSpan("db.trainers.findTrainerOnboardingByWhatsappNumber", async () => {
    const [row] = await db
      .select({
        userId: trainers.userId,
        onboardingStatus: trainers.onboardingStatus,
        currentOnboardingStep: trainers.currentOnboardingStep,
      })
      .from(trainers)
      .where(eq(trainers.whatsappNumber, whatsappNumber))
      .limit(1);
    return row;
  }, ATTRS);
}
