import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import {
  enumCompanies,
  enumInstitutions,
  enumSkills,
  strictEnumDeliveryModes,
  trainerTrainingDeliveredSkills,
  trainerTrainingsDelivered,
  trainerTrainingsDeliveredUrls,
} from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { LookupRecord } from "./lookups.repository";

// trainer_trainings_delivered (+ its proof in trainer_trainings_delivered_urls - ONE row per
// entry written by the API). EVERY read/write is scoped to the trainer (trainer_id = the
// session user), so one trainer can never see or change another's entry.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_trainings_delivered" } as const;

export interface TrainingExperienceRecord {
  id: number;
  place: "institute" | "company";
  organisation: string; // enum_institutions.name or enum_companies.name
  title: string;
  mode: LookupRecord;
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
  isOngoing: boolean;
  numberOfStudents: number;
  description: string | null;
  // The newest url row's key; null only for an entry stored without one (not via this API).
  proofKey: string | null;
  isVerified: boolean;
  skills: LookupRecord[]; // enum_skills via trainer_training_delivered_skills, by name
}

// One query, every name joined in (the organisation is an institution OR a company).
function selectWithNames(db: DbClient) {
  return db
    .select({
      id: trainerTrainingsDelivered.id,
      isDeliveredAtInstitute: trainerTrainingsDelivered.isDeliveredAtInstitute,
      institutionName: enumInstitutions.name,
      companyName: enumCompanies.name,
      title: trainerTrainingsDelivered.title,
      modeId: strictEnumDeliveryModes.id,
      modeName: strictEnumDeliveryModes.name,
      startDate: trainerTrainingsDelivered.startDate,
      endDate: trainerTrainingsDelivered.endDate,
      isOngoing: trainerTrainingsDelivered.isOngoing,
      numberOfStudents: trainerTrainingsDelivered.numberOfStudents,
      description: trainerTrainingsDelivered.description,
      isVerified: trainerTrainingsDelivered.isVerified,
    })
    .from(trainerTrainingsDelivered)
    .leftJoin(enumInstitutions, eq(enumInstitutions.id, trainerTrainingsDelivered.institutionId))
    .leftJoin(enumCompanies, eq(enumCompanies.id, trainerTrainingsDelivered.companyId))
    .innerJoin(strictEnumDeliveryModes, eq(strictEnumDeliveryModes.id, trainerTrainingsDelivered.modeId));
}

type Row = Awaited<ReturnType<ReturnType<typeof selectWithNames>["execute"]>>[number];

// Proof key per entry: the newest url row (rows come id DESC, the first one wins).
async function proofKeysFor(ids: number[], db: DbClient): Promise<Map<number, string>> {
  const keys = new Map<number, string>();
  if (ids.length === 0) return keys;
  const rows = await db
    .select({ trainingDeliveryId: trainerTrainingsDeliveredUrls.trainingDeliveryId, url: trainerTrainingsDeliveredUrls.url })
    .from(trainerTrainingsDeliveredUrls)
    .where(inArray(trainerTrainingsDeliveredUrls.trainingDeliveryId, ids))
    .orderBy(desc(trainerTrainingsDeliveredUrls.id));
  for (const r of rows) if (!keys.has(r.trainingDeliveryId)) keys.set(r.trainingDeliveryId, r.url);
  return keys;
}

// Skills per entry (one query for all of them).
async function skillsFor(ids: number[], db: DbClient): Promise<Map<number, LookupRecord[]>> {
  const byEntry = new Map<number, LookupRecord[]>();
  if (ids.length === 0) return byEntry;
  const rows = await db
    .select({ entryId: trainerTrainingDeliveredSkills.trainingDeliveryId, id: enumSkills.id, name: enumSkills.name })
    .from(trainerTrainingDeliveredSkills)
    .innerJoin(enumSkills, eq(enumSkills.id, trainerTrainingDeliveredSkills.skillId))
    .where(inArray(trainerTrainingDeliveredSkills.trainingDeliveryId, ids))
    .orderBy(asc(enumSkills.normalizedName));
  for (const { entryId, ...skill } of rows) byEntry.set(entryId, [...(byEntry.get(entryId) ?? []), skill]);
  return byEntry;
}

const toRecord = (r: Row, proofKey: string | null, skills: LookupRecord[]): TrainingExperienceRecord => ({
  id: r.id,
  place: r.isDeliveredAtInstitute ? "institute" : "company",
  organisation: (r.isDeliveredAtInstitute ? r.institutionName : r.companyName) ?? "",
  title: r.title,
  mode: { id: r.modeId, name: r.modeName },
  startDate: r.startDate,
  endDate: r.endDate,
  isOngoing: r.isOngoing,
  numberOfStudents: r.numberOfStudents,
  description: r.description,
  proofKey,
  isVerified: r.isVerified,
  skills,
});

async function withProofs(rows: Row[], db: DbClient): Promise<TrainingExperienceRecord[]> {
  const ids = rows.map((r) => r.id);
  const [keys, skills] = [await proofKeysFor(ids, db), await skillsFor(ids, db)];
  return rows.map((r) => toRecord(r, keys.get(r.id) ?? null, skills.get(r.id) ?? []));
}

// Ongoing trainings first, then the most recent start.
export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<TrainingExperienceRecord[]> {
  return withSpan("db.trainer_trainings_delivered.listForTrainer", async () => {
    const rows = await selectWithNames(db)
      .where(eq(trainerTrainingsDelivered.trainerId, trainerId))
      .orderBy(desc(trainerTrainingsDelivered.isOngoing), desc(trainerTrainingsDelivered.startDate), desc(trainerTrainingsDelivered.id));
    return withProofs(rows, db);
  }, ATTRS);
}

// The entry if it belongs to this trainer; else undefined.
export async function findForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<TrainingExperienceRecord | undefined> {
  return withSpan("db.trainer_trainings_delivered.findForTrainer", async () => {
    const rows = await selectWithNames(db)
      .where(and(eq(trainerTrainingsDelivered.id, id), eq(trainerTrainingsDelivered.trainerId, trainerId)))
      .limit(1);
    return (await withProofs(rows, db))[0];
  }, ATTRS);
}

export async function countForTrainer(trainerId: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_trainings_delivered.countForTrainer", async () => {
    const [row] = await db.select({ n: count() }).from(trainerTrainingsDelivered).where(eq(trainerTrainingsDelivered.trainerId, trainerId));
    return row?.n ?? 0;
  }, ATTRS);
}

export interface TrainingExperienceValues {
  isDeliveredAtInstitute: boolean;
  isDeliveredAtCompany: boolean;
  institutionId: number | null;
  companyId: number | null;
  title: string;
  modeId: number;
  startDate: string;
  endDate: string | null;
  isOngoing: boolean;
  numberOfStudents: number;
  description: string | null;
}

// Inserts the entry + its proof url row. Call in a transaction.
export async function insertForTrainer(
  trainerId: number,
  values: TrainingExperienceValues,
  proofKey: string,
  db: DbClient = getDb(),
): Promise<number> {
  return withSpan("db.trainer_trainings_delivered.insertForTrainer", async () => {
    const [row] = await db
      .insert(trainerTrainingsDelivered)
      .values({ ...values, trainerId, isVerified: false })
      .returning({ id: trainerTrainingsDelivered.id });
    await db.insert(trainerTrainingsDeliveredUrls).values({ trainingDeliveryId: row!.id, url: proofKey });
    return row!.id;
  }, ATTRS);
}

// Full replace; resets is_verified (details changed after any check). A new proof key
// replaces the url row(s); null keeps them. Call in a transaction.
// Returns false when the entry isn't this trainer's.
export async function updateForTrainer(
  id: number,
  trainerId: number,
  values: TrainingExperienceValues,
  newProofKey: string | null,
  db: DbClient = getDb(),
): Promise<boolean> {
  return withSpan("db.trainer_trainings_delivered.updateForTrainer", async () => {
    const rows = await db
      .update(trainerTrainingsDelivered)
      .set({ ...values, isVerified: false })
      .where(and(eq(trainerTrainingsDelivered.id, id), eq(trainerTrainingsDelivered.trainerId, trainerId)))
      .returning({ id: trainerTrainingsDelivered.id });
    if (rows.length === 0) return false;
    if (newProofKey) {
      await db.delete(trainerTrainingsDeliveredUrls).where(eq(trainerTrainingsDeliveredUrls.trainingDeliveryId, id));
      await db.insert(trainerTrainingsDeliveredUrls).values({ trainingDeliveryId: id, url: newProofKey });
    }
    return true;
  }, ATTRS);
}

// The entry's skills become exactly `skillIds` (enum_skills ids, no duplicates). Call in the
// save transaction, after the entry is written (and owned - checked by the caller).
export async function replaceSkills(trainingDeliveryId: number, skillIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_training_delivered_skills.replaceSkills", async () => {
    await db.delete(trainerTrainingDeliveredSkills).where(eq(trainerTrainingDeliveredSkills.trainingDeliveryId, trainingDeliveryId));
    if (skillIds.length > 0) {
      await db.insert(trainerTrainingDeliveredSkills).values(skillIds.map((skillId) => ({ trainingDeliveryId, skillId })));
    }
  }, { "db.system": "postgresql", "db.sql.table": "trainer_training_delivered_skills" });
}

// Removes the entry + its url rows + its skill links (FK, no cascade). Call in a transaction.
// Returns the removed proof keys, or null when the entry isn't this trainer's.
export async function deleteForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<string[] | null> {
  return withSpan("db.trainer_trainings_delivered.deleteForTrainer", async () => {
    const [owned] = await db
      .select({ id: trainerTrainingsDelivered.id })
      .from(trainerTrainingsDelivered)
      .where(and(eq(trainerTrainingsDelivered.id, id), eq(trainerTrainingsDelivered.trainerId, trainerId)))
      .limit(1)
      .for("update");
    if (!owned) return null;
    const urls = await db
      .delete(trainerTrainingsDeliveredUrls)
      .where(eq(trainerTrainingsDeliveredUrls.trainingDeliveryId, id))
      .returning({ url: trainerTrainingsDeliveredUrls.url });
    await db.delete(trainerTrainingDeliveredSkills).where(eq(trainerTrainingDeliveredSkills.trainingDeliveryId, id));
    await db.delete(trainerTrainingsDelivered).where(eq(trainerTrainingsDelivered.id, id));
    return urls.map((u) => u.url);
  }, ATTRS);
}
