import { and, count, desc, eq, sql } from "drizzle-orm";
import { trainerAchievementSkills, trainerAchievements } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_achievements. EVERY read/write is scoped to the trainer (trainer_id = the session user).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_achievements" } as const;

export interface AchievementRecord {
  id: number;
  title: string;
  awardedBy: string;
  dateOfAchievement: string | null; // YYYY-MM-DD
  description: string | null;
  proofKey: string | null;
  isVerified: boolean;
}

const selection = {
  id: trainerAchievements.id,
  title: trainerAchievements.title,
  awardedBy: trainerAchievements.awardedBy,
  dateOfAchievement: trainerAchievements.dateOfAchievement,
  description: trainerAchievements.description,
  proofKey: trainerAchievements.proofUrl,
  isVerified: trainerAchievements.isVerified,
};

// Newest year first; entries without a year last.
export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<AchievementRecord[]> {
  return withSpan("db.trainer_achievements.listForTrainer", async () => {
    return db
      .select(selection)
      .from(trainerAchievements)
      .where(eq(trainerAchievements.trainerId, trainerId))
      .orderBy(sql`${trainerAchievements.dateOfAchievement} DESC NULLS LAST`, desc(trainerAchievements.id));
  }, ATTRS);
}

// The entry if it belongs to this trainer; else undefined.
export async function findForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<AchievementRecord | undefined> {
  return withSpan("db.trainer_achievements.findForTrainer", async () => {
    const [row] = await db
      .select(selection)
      .from(trainerAchievements)
      .where(and(eq(trainerAchievements.id, id), eq(trainerAchievements.trainerId, trainerId)))
      .limit(1);
    return row;
  }, ATTRS);
}

export async function countForTrainer(trainerId: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_achievements.countForTrainer", async () => {
    const [row] = await db.select({ n: count() }).from(trainerAchievements).where(eq(trainerAchievements.trainerId, trainerId));
    return row?.n ?? 0;
  }, ATTRS);
}

export interface AchievementValues {
  title: string;
  awardedBy: string;
  dateOfAchievement: string | null;
  description: string | null;
  proofUrl: string | null;
}

export async function insertForTrainer(trainerId: number, values: AchievementValues, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_achievements.insertForTrainer", async () => {
    const [row] = await db
      .insert(trainerAchievements)
      .values({ ...values, trainerId, isVerified: false })
      .returning({ id: trainerAchievements.id });
    return row!.id;
  }, ATTRS);
}

// Full replace; resets is_verified. Returns false when the entry isn't this trainer's.
export async function updateForTrainer(id: number, trainerId: number, values: AchievementValues, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainer_achievements.updateForTrainer", async () => {
    const rows = await db
      .update(trainerAchievements)
      .set({ ...values, isVerified: false })
      .where(and(eq(trainerAchievements.id, id), eq(trainerAchievements.trainerId, trainerId)))
      .returning({ id: trainerAchievements.id });
    return rows.length > 0;
  }, ATTRS);
}

// Removes the entry + its trainer_achievement_skills links (FK, no cascade). Call in a
// transaction. Returns { proofKey } (null when it had none), or undefined when not this trainer's.
export async function deleteForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<{ proofKey: string | null } | undefined> {
  return withSpan("db.trainer_achievements.deleteForTrainer", async () => {
    const [owned] = await db
      .select({ proofKey: trainerAchievements.proofUrl })
      .from(trainerAchievements)
      .where(and(eq(trainerAchievements.id, id), eq(trainerAchievements.trainerId, trainerId)))
      .limit(1)
      .for("update");
    if (!owned) return undefined;
    await db.delete(trainerAchievementSkills).where(eq(trainerAchievementSkills.trainerAchievementId, id));
    await db.delete(trainerAchievements).where(eq(trainerAchievements.id, id));
    return owned;
  }, ATTRS);
}
