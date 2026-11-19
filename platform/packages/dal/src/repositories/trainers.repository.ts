import { eq } from "drizzle-orm";
import { enumCities, strictEnumStates, trainers, users } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";
import type { CityRecord } from "./locations.repository";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainers" } as const;

export interface TrainerResumeRecord {
  userId: number;
  sourceResumeKey: string | null;
}

// Creates the trainers row for `userId` if missing (column defaults: self_serve,
// submitted; name/slug null), then LOCKS it (SELECT ... FOR UPDATE) until the
// transaction ends, so concurrent writes for the same trainer run one after
// another. Must be called with a transaction `db`.
export async function ensureTrainerForUpdate(userId: number, db: DbClient = getDb()): Promise<TrainerResumeRecord> {
  return withSpan("db.trainers.ensureTrainerForUpdate", async () => {
    await db.insert(trainers).values({ userId }).onConflictDoNothing({ target: trainers.userId });
    const [row] = await db
      .select({ userId: trainers.userId, sourceResumeKey: trainers.sourceResumeKey })
      .from(trainers)
      .where(eq(trainers.userId, userId))
      .for("update");
    return row!;
  }, ATTRS);
}

// LOCKS the trainer's EXISTING row (never creates one) until the transaction ends.
// False when there is no trainers row (step 2 never saved). Call with a transaction `db`.
export async function lockExistingTrainer(userId: number, db: DbClient = getDb()): Promise<boolean> {
  return withSpan("db.trainers.lockExistingTrainer", async () => {
    const [row] = await db.select({ userId: trainers.userId }).from(trainers).where(eq(trainers.userId, userId)).for("update");
    return !!row;
  }, ATTRS);
}

// Read-only: the stored resume key, or undefined when there is no trainers row yet.
export async function findSourceResumeKey(userId: number, db: DbClient = getDb()): Promise<string | null | undefined> {
  return withSpan("db.trainers.findSourceResumeKey", async () => {
    const [row] = await db
      .select({ sourceResumeKey: trainers.sourceResumeKey })
      .from(trainers)
      .where(eq(trainers.userId, userId))
      .limit(1);
    return row?.sourceResumeKey;
  }, ATTRS);
}

export async function setSourceResumeKey(userId: number, key: string, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainers.setSourceResumeKey", async () => {
    await db.update(trainers).set({ sourceResumeKey: key }).where(eq(trainers.userId, userId));
  }, ATTRS);
}

// Profile details - Basic information. The photo key lives on users.avatar_url.
export interface TrainerBasicInfoRecord {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  headline: string | null;
  about: string | null;
  city: CityRecord | null;
  avatarKey: string | null;
}

// ONE query: users (avatar) LEFT JOIN trainers -> city -> state. No trainers row
// yet = every trainer field null.
export async function findBasicInfo(userId: number, db: DbClient = getDb()): Promise<TrainerBasicInfoRecord> {
  return withSpan("db.trainers.findBasicInfo", async () => {
    const [row] = await db
      .select({
        firstName: trainers.firstName,
        middleName: trainers.middleName,
        lastName: trainers.lastName,
        headline: trainers.headline,
        about: trainers.about,
        avatarKey: users.avatarUrl,
        cityId: enumCities.id,
        cityName: enumCities.name,
        stateId: strictEnumStates.id,
        stateName: strictEnumStates.name,
      })
      .from(users)
      .leftJoin(trainers, eq(trainers.userId, users.id))
      .leftJoin(enumCities, eq(enumCities.id, trainers.cityId))
      .leftJoin(strictEnumStates, eq(strictEnumStates.id, enumCities.stateId))
      .where(eq(users.id, userId))
      .limit(1);
    const { cityId, cityName, stateId, stateName, ...rest } = row ?? {
      firstName: null, middleName: null, lastName: null, headline: null, about: null, avatarKey: null,
      cityId: null, cityName: null, stateId: null, stateName: null,
    };
    const city =
      cityId !== null && cityName !== null && stateId !== null && stateName !== null
        ? { id: cityId, name: cityName, state: { id: stateId, name: stateName } }
        : null;
    return { ...rest, city };
  }, ATTRS);
}

export interface TrainerBasicInfoUpdate {
  firstName: string;
  middleName: string | null;
  lastName: string;
  headline: string;
  about: string | null;
  cityId: number;
}

// Full replace of the Basic information columns (null clears an optional field).
export async function updateBasicInfo(userId: number, values: TrainerBasicInfoUpdate, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainers.updateBasicInfo", async () => {
    await db.update(trainers).set(values).where(eq(trainers.userId, userId));
  }, ATTRS);
}

// Teaching step 4: the one-sentence signature specialization (null = not given).
export async function findSignatureSpecialization(userId: number, db: DbClient = getDb()): Promise<string | null | undefined> {
  return withSpan("db.trainers.findSignatureSpecialization", async () => {
    const [row] = await db
      .select({ signatureSpecialization: trainers.signatureSpecialization })
      .from(trainers)
      .where(eq(trainers.userId, userId))
      .limit(1);
    return row?.signatureSpecialization;
  }, ATTRS);
}

export async function setSignatureSpecialization(userId: number, value: string | null, db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainers.setSignatureSpecialization", async () => {
    await db.update(trainers).set({ signatureSpecialization: value }).where(eq(trainers.userId, userId));
  }, ATTRS);
}
