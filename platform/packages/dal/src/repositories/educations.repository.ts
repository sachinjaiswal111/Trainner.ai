import { and, asc, count, eq, max } from "drizzle-orm";
import {
  enumDegreeTypes,
  enumFieldsOfStudy,
  enumInstitutions,
  enumSpecializations,
  trainerEducationalSkills,
  trainerEducations,
} from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { LookupRecord } from "./lookups.repository";

// trainer_educations. EVERY read/write is scoped to the trainer (trainer_id = the session
// user). The list order is display_order (0 = the highest degree), then id.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_educations" } as const;

export interface EducationRecord {
  id: number;
  degreeType: LookupRecord;
  fieldOfStudy: string;
  specialization: string | null;
  institution: string;
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
  isOngoing: boolean;
  gradeType: "percentage" | "cgpa" | null;
  grade: string | null; // numeric -> string
  displayOrder: number;
  certificateKey: string;
  isVerified: boolean;
}

// One query, every name joined in.
function selectWithNames(db: DbClient) {
  return db
    .select({
      id: trainerEducations.id,
      degreeTypeId: enumDegreeTypes.id,
      degreeTypeName: enumDegreeTypes.name,
      fieldOfStudy: enumFieldsOfStudy.name,
      specialization: enumSpecializations.name,
      institution: enumInstitutions.name,
      startDate: trainerEducations.startDate,
      endDate: trainerEducations.endDate,
      isOngoing: trainerEducations.isOngoing,
      gradeType: trainerEducations.gradeType,
      grade: trainerEducations.percentage,
      displayOrder: trainerEducations.displayOrder,
      certificateKey: trainerEducations.certificateUrl,
      isVerified: trainerEducations.isVerified,
    })
    .from(trainerEducations)
    .innerJoin(enumDegreeTypes, eq(enumDegreeTypes.id, trainerEducations.degreeTypeId))
    .innerJoin(enumFieldsOfStudy, eq(enumFieldsOfStudy.id, trainerEducations.fieldOfStudyId))
    .leftJoin(enumSpecializations, eq(enumSpecializations.id, trainerEducations.specializationId))
    .innerJoin(enumInstitutions, eq(enumInstitutions.id, trainerEducations.institutionId));
}

type Row = Awaited<ReturnType<ReturnType<typeof selectWithNames>["execute"]>>[number];

const toRecord = ({ degreeTypeId, degreeTypeName, ...r }: Row): EducationRecord => ({
  ...r,
  degreeType: { id: degreeTypeId, name: degreeTypeName },
});

// Highest degree first (display_order), then the order they were added.
export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<EducationRecord[]> {
  return withSpan("db.trainer_educations.listForTrainer", async () => {
    const rows = await selectWithNames(db)
      .where(eq(trainerEducations.trainerId, trainerId))
      .orderBy(asc(trainerEducations.displayOrder), asc(trainerEducations.id));
    return rows.map(toRecord);
  }, ATTRS);
}

// The entry if it belongs to this trainer; else undefined.
export async function findForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<EducationRecord | undefined> {
  return withSpan("db.trainer_educations.findForTrainer", async () => {
    const [row] = await selectWithNames(db)
      .where(and(eq(trainerEducations.id, id), eq(trainerEducations.trainerId, trainerId)))
      .limit(1);
    return row && toRecord(row);
  }, ATTRS);
}

export async function countForTrainer(trainerId: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_educations.countForTrainer", async () => {
    const [row] = await db.select({ n: count() }).from(trainerEducations).where(eq(trainerEducations.trainerId, trainerId));
    return row?.n ?? 0;
  }, ATTRS);
}

export interface EducationValues {
  degreeTypeId: number;
  fieldOfStudyId: number;
  specializationId: number | null;
  institutionId: number;
  startDate: string;
  endDate: string | null;
  isOngoing: boolean;
  gradeType: "percentage" | "cgpa" | null;
  percentage: string | null;
  certificateUrl: string;
}

// Appends the entry at the END of the list (the first entry ever = the highest degree).
// Call in a transaction, under the trainers-row lock.
export async function insertForTrainer(trainerId: number, values: EducationValues, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_educations.insertForTrainer", async () => {
    const [last] = await db
      .select({ order: max(trainerEducations.displayOrder) })
      .from(trainerEducations)
      .where(eq(trainerEducations.trainerId, trainerId));
    const displayOrder = last?.order === null || last?.order === undefined ? 0 : last.order + 1;
    const [row] = await db
      .insert(trainerEducations)
      .values({ ...values, trainerId, displayOrder, isVerified: false })
      .returning({ id: trainerEducations.id });
    return row!.id;
  }, ATTRS);
}

// Full replace (order kept); resets is_verified. Returns false when the entry isn't this trainer's.
export async function updateForTrainer(id: number, trainerId: number, values: EducationValues, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainer_educations.updateForTrainer", async () => {
    const rows = await db
      .update(trainerEducations)
      .set({ ...values, isVerified: false })
      .where(and(eq(trainerEducations.id, id), eq(trainerEducations.trainerId, trainerId)))
      .returning({ id: trainerEducations.id });
    return rows.length > 0;
  }, ATTRS);
}

// Moves the entry to the top (display_order 0) and renumbers the rest 1..n in their current
// order. Call in a transaction, under the trainers-row lock. False when not this trainer's.
export async function makeHighestForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainer_educations.makeHighestForTrainer", async () => {
    const rows = await db
      .select({ id: trainerEducations.id })
      .from(trainerEducations)
      .where(eq(trainerEducations.trainerId, trainerId))
      .orderBy(asc(trainerEducations.displayOrder), asc(trainerEducations.id));
    if (!rows.some((r) => r.id === id)) return false;
    const ordered = [id, ...rows.map((r) => r.id).filter((rid) => rid !== id)];
    for (const [displayOrder, rid] of ordered.entries()) {
      await db.update(trainerEducations).set({ displayOrder }).where(eq(trainerEducations.id, rid));
    }
    return true;
  }, ATTRS);
}

// Removes the entry + its trainer_educational_skills links (FK, no cascade). Call in a
// transaction. Returns its certificate key, or null when the entry isn't this trainer's.
export async function deleteForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<string | null> {
  return withSpan("db.trainer_educations.deleteForTrainer", async () => {
    const [owned] = await db
      .select({ certificateUrl: trainerEducations.certificateUrl })
      .from(trainerEducations)
      .where(and(eq(trainerEducations.id, id), eq(trainerEducations.trainerId, trainerId)))
      .limit(1)
      .for("update");
    if (!owned) return null;
    await db.delete(trainerEducationalSkills).where(eq(trainerEducationalSkills.educationId, id));
    await db.delete(trainerEducations).where(eq(trainerEducations.id, id));
    return owned.certificateUrl;
  }, ATTRS);
}
