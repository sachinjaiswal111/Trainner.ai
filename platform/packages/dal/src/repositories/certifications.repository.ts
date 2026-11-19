import { and, count, desc, eq } from "drizzle-orm";
import { enumCertifications, enumIssuers, trainerCertificationSkills, trainerCertifications } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_certifications. EVERY read/write is scoped to the trainer (trainer_id = the session user).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_certifications" } as const;

export interface CertificationRecord {
  id: number;
  certification: string; // enum_certifications.name
  issuer: string; // enum_issuers.name
  issueDate: string; // YYYY-MM-DD
  expiryDate: string | null;
  doesExpire: boolean;
  credentialId: string | null;
  url: string | null;
  fileKey: string | null;
  isVerified: boolean;
}

// One query, both names joined in.
function selectWithNames(db: DbClient) {
  return db
    .select({
      id: trainerCertifications.id,
      certification: enumCertifications.name,
      issuer: enumIssuers.name,
      issueDate: trainerCertifications.issueDate,
      expiryDate: trainerCertifications.expiryDate,
      doesExpire: trainerCertifications.doesExpire,
      credentialId: trainerCertifications.credentialId,
      url: trainerCertifications.url,
      fileKey: trainerCertifications.certificateFileUrl,
      isVerified: trainerCertifications.isVerified,
    })
    .from(trainerCertifications)
    .innerJoin(enumCertifications, eq(enumCertifications.id, trainerCertifications.certificationId))
    .innerJoin(enumIssuers, eq(enumIssuers.id, trainerCertifications.issuerId));
}

// Newest issue first.
export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<CertificationRecord[]> {
  return withSpan("db.trainer_certifications.listForTrainer", async () => {
    return selectWithNames(db)
      .where(eq(trainerCertifications.trainerId, trainerId))
      .orderBy(desc(trainerCertifications.issueDate), desc(trainerCertifications.id));
  }, ATTRS);
}

// The entry if it belongs to this trainer; else undefined.
export async function findForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<CertificationRecord | undefined> {
  return withSpan("db.trainer_certifications.findForTrainer", async () => {
    const [row] = await selectWithNames(db)
      .where(and(eq(trainerCertifications.id, id), eq(trainerCertifications.trainerId, trainerId)))
      .limit(1);
    return row;
  }, ATTRS);
}

export async function countForTrainer(trainerId: number, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_certifications.countForTrainer", async () => {
    const [row] = await db.select({ n: count() }).from(trainerCertifications).where(eq(trainerCertifications.trainerId, trainerId));
    return row?.n ?? 0;
  }, ATTRS);
}

export interface CertificationValues {
  certificationId: number;
  issuerId: number;
  issueDate: string;
  expiryDate: string | null;
  doesExpire: boolean;
  credentialId: string | null;
  url: string | null;
  certificateFileUrl: string | null;
}

export async function insertForTrainer(trainerId: number, values: CertificationValues, db: DbClient = getDb()): Promise<number> {
  return withSpan("db.trainer_certifications.insertForTrainer", async () => {
    const [row] = await db
      .insert(trainerCertifications)
      .values({ ...values, trainerId, isVerified: false })
      .returning({ id: trainerCertifications.id });
    return row!.id;
  }, ATTRS);
}

// Full replace; resets is_verified. Returns false when the entry isn't this trainer's.
export async function updateForTrainer(id: number, trainerId: number, values: CertificationValues, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainer_certifications.updateForTrainer", async () => {
    const rows = await db
      .update(trainerCertifications)
      .set({ ...values, isVerified: false })
      .where(and(eq(trainerCertifications.id, id), eq(trainerCertifications.trainerId, trainerId)))
      .returning({ id: trainerCertifications.id });
    return rows.length > 0;
  }, ATTRS);
}

// Removes the entry + its trainer_certification_skills links (FK, no cascade). Call in a
// transaction. Returns { fileKey } (null when it had no file), or undefined when not this trainer's.
export async function deleteForTrainer(id: number, trainerId: number, db: DbClient = getDb()): Promise<{ fileKey: string | null } | undefined> {
  return withSpan("db.trainer_certifications.deleteForTrainer", async () => {
    const [owned] = await db
      .select({ fileKey: trainerCertifications.certificateFileUrl })
      .from(trainerCertifications)
      .where(and(eq(trainerCertifications.id, id), eq(trainerCertifications.trainerId, trainerId)))
      .limit(1)
      .for("update");
    if (!owned) return undefined;
    await db.delete(trainerCertificationSkills).where(eq(trainerCertificationSkills.certificationId, id));
    await db.delete(trainerCertifications).where(eq(trainerCertifications.id, id));
    return owned;
  }, ATTRS);
}
