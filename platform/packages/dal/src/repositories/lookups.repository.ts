import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import {
  enumCertifications,
  enumCompanies,
  enumDegreeTypes,
  enumDesignations,
  enumFieldsOfStudy,
  enumInstitutions,
  enumIssuers,
  enumLanguages,
  enumSkills,
  enumSpecializations,
  enumStreams,
  enumTrainingKinds,
  strictEnumDeliveryModes,
  strictEnumEmploymentTypes,
} from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// Lookups typed / picked by trainers: companies, designations, institutions, fields of study,
// specializations (free text, find-or-add), degree types (seeded dropdown)
// and employment types + delivery modes (fixed lists).
const ATTRS = { "db.system": "postgresql" } as const;

export interface LookupRecord {
  id: number;
  name: string;
}

export interface NewPendingLookup {
  name: string;
  normalizedName: string;
  createdByUserId: number;
}

// The company with this normalized name - created PENDING (not approved) when missing.
// Insert-if-missing then read: concurrent adds of the same name end on one row
// (uq_enum_companies_normalized_name). An existing row is reused, approved or not.
export async function findOrCreateCompany(company: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  return withSpan("db.enum_companies.findOrCreateCompany", async () => {
    await db.insert(enumCompanies).values({ ...company, isAdminApproved: false }).onConflictDoNothing({ target: enumCompanies.normalizedName });
    const [row] = await db
      .select({ id: enumCompanies.id, name: enumCompanies.name })
      .from(enumCompanies)
      .where(eq(enumCompanies.normalizedName, company.normalizedName))
      .limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": "enum_companies" });
}

// Same for a designation (the role / title).
export async function findOrCreateDesignation(designation: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  return withSpan("db.enum_designations.findOrCreateDesignation", async () => {
    await db
      .insert(enumDesignations)
      .values({ ...designation, isAdminApproved: false })
      .onConflictDoNothing({ target: enumDesignations.normalizedName });
    const [row] = await db
      .select({ id: enumDesignations.id, name: enumDesignations.name })
      .from(enumDesignations)
      .where(eq(enumDesignations.normalizedName, designation.normalizedName))
      .limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": "enum_designations" });
}

export async function listEmploymentTypes(db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.strict_enum_employment_types.listEmploymentTypes", async () => {
    return db
      .select({ id: strictEnumEmploymentTypes.id, name: strictEnumEmploymentTypes.name })
      .from(strictEnumEmploymentTypes)
      .orderBy(asc(strictEnumEmploymentTypes.id));
  }, { ...ATTRS, "db.sql.table": "strict_enum_employment_types" });
}

export async function findEmploymentTypeById(id: number, db: DbClient = getDb()): Promise<LookupRecord | undefined> {
  return withSpan("db.strict_enum_employment_types.findEmploymentTypeById", async () => {
    const [row] = await db
      .select({ id: strictEnumEmploymentTypes.id, name: strictEnumEmploymentTypes.name })
      .from(strictEnumEmploymentTypes)
      .where(eq(strictEnumEmploymentTypes.id, id))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": "strict_enum_employment_types" });
}

// Same find-or-add for a college / institute (training experience).
export async function findOrCreateInstitution(institution: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  return withSpan("db.enum_institutions.findOrCreateInstitution", async () => {
    await db
      .insert(enumInstitutions)
      .values({ ...institution, isAdminApproved: false })
      .onConflictDoNothing({ target: enumInstitutions.normalizedName });
    const [row] = await db
      .select({ id: enumInstitutions.id, name: enumInstitutions.name })
      .from(enumInstitutions)
      .where(eq(enumInstitutions.normalizedName, institution.normalizedName))
      .limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": "enum_institutions" });
}

export async function listDeliveryModes(db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.strict_enum_delivery_modes.listDeliveryModes", async () => {
    return db
      .select({ id: strictEnumDeliveryModes.id, name: strictEnumDeliveryModes.name })
      .from(strictEnumDeliveryModes)
      .orderBy(asc(strictEnumDeliveryModes.id));
  }, { ...ATTRS, "db.sql.table": "strict_enum_delivery_modes" });
}

export async function findDeliveryModeById(id: number, db: DbClient = getDb()): Promise<LookupRecord | undefined> {
  return withSpan("db.strict_enum_delivery_modes.findDeliveryModeById", async () => {
    const [row] = await db
      .select({ id: strictEnumDeliveryModes.id, name: strictEnumDeliveryModes.name })
      .from(strictEnumDeliveryModes)
      .where(eq(strictEnumDeliveryModes.id, id))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": "strict_enum_delivery_modes" });
}

// Same find-or-add for a field of study / a specialization (education).
export async function findOrCreateFieldOfStudy(field: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  return withSpan("db.enum_fields_of_study.findOrCreateFieldOfStudy", async () => {
    await db
      .insert(enumFieldsOfStudy)
      .values({ ...field, isAdminApproved: false })
      .onConflictDoNothing({ target: enumFieldsOfStudy.normalizedName });
    const [row] = await db
      .select({ id: enumFieldsOfStudy.id, name: enumFieldsOfStudy.name })
      .from(enumFieldsOfStudy)
      .where(eq(enumFieldsOfStudy.normalizedName, field.normalizedName))
      .limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": "enum_fields_of_study" });
}

export async function findOrCreateSpecialization(specialization: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  return withSpan("db.enum_specializations.findOrCreateSpecialization", async () => {
    await db
      .insert(enumSpecializations)
      .values({ ...specialization, isAdminApproved: false })
      .onConflictDoNothing({ target: enumSpecializations.normalizedName });
    const [row] = await db
      .select({ id: enumSpecializations.id, name: enumSpecializations.name })
      .from(enumSpecializations)
      .where(eq(enumSpecializations.normalizedName, specialization.normalizedName))
      .limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": "enum_specializations" });
}

// The degree dropdown: APPROVED degree types in seed order.
export async function listDegreeTypes(db: DbClient = getDb()): Promise<LookupRecord[]> {
  return withSpan("db.enum_degree_types.listDegreeTypes", async () => {
    return db
      .select({ id: enumDegreeTypes.id, name: enumDegreeTypes.name })
      .from(enumDegreeTypes)
      .where(eq(enumDegreeTypes.isAdminApproved, true))
      .orderBy(asc(enumDegreeTypes.id));
  }, { ...ATTRS, "db.sql.table": "enum_degree_types" });
}

// An APPROVED degree type by id (only those can be chosen).
export async function findDegreeTypeById(id: number, db: DbClient = getDb()): Promise<LookupRecord | undefined> {
  return withSpan("db.enum_degree_types.findDegreeTypeById", async () => {
    const [row] = await db
      .select({ id: enumDegreeTypes.id, name: enumDegreeTypes.name })
      .from(enumDegreeTypes)
      .where(and(eq(enumDegreeTypes.id, id), eq(enumDegreeTypes.isAdminApproved, true)))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": "enum_degree_types" });
}

// Free-text lookups the step 3 pickers search (same id/name/normalized_name/approval/creator
// columns in every table).
const SEARCHABLE = {
  institutions: enumInstitutions,
  companies: enumCompanies,
  "fields-of-study": enumFieldsOfStudy,
  specializations: enumSpecializations,
  "certification-names": enumCertifications,
  issuers: enumIssuers,
  skills: enumSkills,
  languages: enumLanguages,
  "training-kinds": enumTrainingKinds,
  streams: enumStreams,
} as const;
export type SearchableLookup = keyof typeof SEARCHABLE;

// Same find-or-add (PENDING) as findOrCreateCompany, for any searchable list - used by
// certifications ("certification-names", "issuers") and work / training skills ("skills").
export async function findOrCreatePending(kind: SearchableLookup, lookup: NewPendingLookup, db: DbClient = getDb()): Promise<LookupRecord> {
  const t = SEARCHABLE[kind] as typeof enumCompanies;
  return withSpan("db.lookups.findOrCreatePending", async () => {
    await db.insert(t).values({ ...lookup, isAdminApproved: false }).onConflictDoNothing({ target: t.normalizedName });
    const [row] = await db.select({ id: t.id, name: t.name }).from(t).where(eq(t.normalizedName, lookup.normalizedName)).limit(1);
    return row!;
  }, { ...ATTRS, "db.sql.table": kind });
}

// A picked row by id, only when `userId` may use it: approved, or their own pending one.
// Undefined = not on the list (the caller answers 400, it never trusts a bare id).
export async function findUsableLookup(
  kind: SearchableLookup,
  id: number,
  userId: number,
  db: DbClient = getDb(),
): Promise<LookupRecord | undefined> {
  const t = SEARCHABLE[kind] as typeof enumCompanies;
  return withSpan("db.lookups.findUsableLookup", async () => {
    const [row] = await db
      .select({ id: t.id, name: t.name })
      .from(t)
      .where(and(eq(t.id, id), or(eq(t.isAdminApproved, true), eq(t.createdByUserId, userId))))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": kind });
}

// LIKE wildcards in the user's text are matched literally.
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

// Up to `limit` names `userId` may pick - approved, or their own pending ones - whose
// normalized name contains `normalizedQuery` ("" = all). Names STARTING with it come first.
export async function searchLookups(
  kind: SearchableLookup,
  userId: number,
  normalizedQuery: string,
  limit: number,
  db: DbClient = getDb(),
): Promise<LookupRecord[]> {
  const t = SEARCHABLE[kind] as typeof enumCompanies; // identical id/name/normalized_name/approval columns
  return withSpan("db.lookups.searchLookups", async () => {
    const q = escapeLike(normalizedQuery);
    return db
      .select({ id: t.id, name: t.name })
      .from(t)
      .where(
        and(
          or(eq(t.isAdminApproved, true), eq(t.createdByUserId, userId)),
          q ? ilike(t.normalizedName, `%${q}%`) : undefined,
        ),
      )
      .orderBy(sql`${t.normalizedName} LIKE ${`${q}%`} DESC`, asc(t.normalizedName))
      .limit(limit);
  }, { ...ATTRS, "db.sql.table": kind });
}
