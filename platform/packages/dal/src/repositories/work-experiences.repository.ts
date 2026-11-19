import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import {
  enumCities,
  enumCompanies,
  enumDesignations,
  enumSkills,
  strictEnumCountries,
  strictEnumEmploymentTypes,
  strictEnumStates,
  trainerWorkExperiences,
  trainerWorkSkills,
} from "@trainerr/db";
import type { RoleCategory } from "@trainerr/enums";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { CityRecord, CountryRecord } from "./locations.repository";
import type { LookupRecord } from "./lookups.repository";

// trainer_work_experiences. EVERY read/write is scoped to the trainer (trainer_id =
// the session user), so one trainer can never see or change another's entry.
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_work_experiences" } as const;

export interface WorkExperienceRecord {
  id: number;
  title: string; // enum_designations.name
  company: string; // enum_companies.name
  roleCategory: RoleCategory;
  employmentType: LookupRecord;
  startDate: string; // YYYY-MM-DD
  endDate: string | null;
  isOngoing: boolean;
  city: CityRecord;
  country: CountryRecord;
  description: string | null;
  proofKey: string;
  isVerified: boolean;
  skills: LookupRecord[]; // enum_skills via trainer_work_skills, by name
}

// One query, every name joined in.
function selectWithNames(db: DbClient) {
  return db
    .select({
      id: trainerWorkExperiences.id,
      title: enumDesignations.name,
      company: enumCompanies.name,
      roleCategory: trainerWorkExperiences.roleCategory,
      employmentTypeId: strictEnumEmploymentTypes.id,
      employmentTypeName: strictEnumEmploymentTypes.name,
      startDate: trainerWorkExperiences.startDate,
      endDate: trainerWorkExperiences.endDate,
      isOngoing: trainerWorkExperiences.isOngoing,
      cityId: enumCities.id,
      cityName: enumCities.name,
      stateId: strictEnumStates.id,
      stateName: strictEnumStates.name,
      countryId: strictEnumCountries.id,
      countryName: strictEnumCountries.name,
      description: trainerWorkExperiences.description,
      proofKey: trainerWorkExperiences.proofUrl,
      isVerified: trainerWorkExperiences.isVerified,
    })
    .from(trainerWorkExperiences)
    .innerJoin(enumDesignations, eq(enumDesignations.id, trainerWorkExperiences.designationId))
    .innerJoin(enumCompanies, eq(enumCompanies.id, trainerWorkExperiences.companyId))
    .innerJoin(strictEnumEmploymentTypes, eq(strictEnumEmploymentTypes.id, trainerWorkExperiences.employmentTypeId))
    .innerJoin(enumCities, eq(enumCities.id, trainerWorkExperiences.cityId))
    .innerJoin(strictEnumStates, eq(strictEnumStates.id, enumCities.stateId))
    .innerJoin(strictEnumCountries, eq(strictEnumCountries.id, strictEnumStates.countryId));
}

type Row = Awaited<ReturnType<ReturnType<typeof selectWithNames>["execute"]>>[number];

// Skills per entry (one query for all of them).
async function skillsFor(ids: number[], db: DbClient): Promise<Map<number, LookupRecord[]>> {
  const byEntry = new Map<number, LookupRecord[]>();
  if (ids.length === 0) return byEntry;
  const rows = await db
    .select({ entryId: trainerWorkSkills.workExperienceId, id: enumSkills.id, name: enumSkills.name })
    .from(trainerWorkSkills)
    .innerJoin(enumSkills, eq(enumSkills.id, trainerWorkSkills.skillId))
    .where(inArray(trainerWorkSkills.workExperienceId, ids))
    .orderBy(asc(enumSkills.normalizedName));
  for (const { entryId, ...skill } of rows) byEntry.set(entryId, [...(byEntry.get(entryId) ?? []), skill]);
  return byEntry;
}

async function withSkills(rows: Row[], db: DbClient): Promise<WorkExperienceRecord[]> {
  const skills = await skillsFor(rows.map((r) => r.id), db);
  return rows.map((r) => toRecord(r, skills.get(r.id) ?? []));
}

const toRecord = (r: Row, skills: LookupRecord[]): WorkExperienceRecord => ({
  id: r.id,
  title: r.title,
  company: r.company,
  roleCategory: r.roleCategory,
  employmentType: { id: r.employmentTypeId, name: r.employmentTypeName },
  startDate: r.startDate,
  endDate: r.endDate,
  isOngoing: r.isOngoing,
  city: { id: r.cityId, name: r.cityName, state: { id: r.stateId, name: r.stateName } },
  country: { id: r.countryId, name: r.countryName },
  description: r.description,
  proofKey: r.proofKey,
  isVerified: r.isVerified,
  skills,
});

// Current roles first, then the most recent start.
export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<WorkExperienceRecord[]> {
  return withSpan("db.trainer_work_experiences.listForTrainer", async () => {
    const rows = await selectWithNames(db)
      .where(eq(trainerWorkExperiences.trainerId, trainerId))
      .orderBy(desc(trainerWorkExperiences.isOngoing), desc(trainerWorkExperiences.startDate), desc(trainerWorkExperiences.id));
    return withSkills(rows, db);
  }, ATTRS);
}

// The entry if it belongs to this trainer; else undefined.
export async function findForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<WorkExperienceRecord | undefined> {
  return withSpan("db.trainer_work_experiences.findForTrainer", async () => {
    const rows = await selectWithNames(db)
      .where(and(eq(trainerWorkExperiences.id, id), eq(trainerWorkExperiences.trainerId, trainerId)))
      .limit(1);
    return (await withSkills(rows, db))[0];
  }, ATTRS);
}

export async function countForTrainer(trainerId: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_work_experiences.countForTrainer", async () => {
    const [row] = await db.select({ n: count() }).from(trainerWorkExperiences).where(eq(trainerWorkExperiences.trainerId, trainerId));
    return row?.n ?? 0;
  }, ATTRS);
}

export interface WorkExperienceValues {
  companyId: number;
  designationId: number;
  roleCategory: RoleCategory;
  employmentTypeId: number;
  cityId: number;
  startDate: string;
  endDate: string | null;
  isOngoing: boolean;
  description: string;
  proofUrl: string;
}

export async function insertForTrainer(trainerId: number, values: WorkExperienceValues, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_work_experiences.insertForTrainer", async () => {
    const [row] = await db
      .insert(trainerWorkExperiences)
      .values({ ...values, trainerId, isVerified: false })
      .returning({ id: trainerWorkExperiences.id });
    return row!.id;
  }, ATTRS);
}

// Full replace; resets is_verified (details changed after any check - user decision).
// Returns false when the entry isn't this trainer's.
export async function updateForTrainer(
  id: number,
  trainerId: number,
  values: WorkExperienceValues,
  db: DbClient = getDb(),
): Promise<boolean> {
  return withSpan("db.trainer_work_experiences.updateForTrainer", async () => {
    const rows = await db
      .update(trainerWorkExperiences)
      .set({ ...values, isVerified: false })
      .where(and(eq(trainerWorkExperiences.id, id), eq(trainerWorkExperiences.trainerId, trainerId)))
      .returning({ id: trainerWorkExperiences.id });
    return rows.length > 0;
  }, ATTRS);
}

// The entry's skills become exactly `skillIds` (enum_skills ids, no duplicates). Call in the
// save transaction, after the entry is written (and owned - checked by the caller).
export async function replaceSkills(workExperienceId: number, skillIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_work_skills.replaceSkills", async () => {
    await db.delete(trainerWorkSkills).where(eq(trainerWorkSkills.workExperienceId, workExperienceId));
    if (skillIds.length > 0) {
      await db.insert(trainerWorkSkills).values(skillIds.map((skillId) => ({ workExperienceId, skillId })));
    }
  }, { "db.system": "postgresql", "db.sql.table": "trainer_work_skills" });
}

// Removes the entry + its trainer_work_skills links (FK, no cascade). Call in a transaction.
// Returns false when the entry isn't this trainer's.
export async function deleteForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainer_work_experiences.deleteForTrainer", async () => {
    const [owned] = await db
      .select({ id: trainerWorkExperiences.id })
      .from(trainerWorkExperiences)
      .where(and(eq(trainerWorkExperiences.id, id), eq(trainerWorkExperiences.trainerId, trainerId)))
      .limit(1)
      .for("update");
    if (!owned) return false;
    await db.delete(trainerWorkSkills).where(eq(trainerWorkSkills.workExperienceId, id));
    await db.delete(trainerWorkExperiences).where(eq(trainerWorkExperiences.id, id));
    return true;
  }, ATTRS);
}
