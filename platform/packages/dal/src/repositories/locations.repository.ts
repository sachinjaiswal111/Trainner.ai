import { and, asc, eq, or } from "drizzle-orm";
import { enumCities, strictEnumCountries, strictEnumStates } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// strict_enum_states + enum_cities (the trainer's base city picker).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "enum_cities" } as const;

export interface StateRecord {
  id: number;
  name: string;
}

// strict_enum_countries row (same shape as a state).
export type CountryRecord = StateRecord;

export interface CityRecord {
  id: number;
  name: string;
  state: StateRecord;
}

const citySelection = {
  id: enumCities.id,
  name: enumCities.name,
  stateId: strictEnumStates.id,
  stateName: strictEnumStates.name,
};

const toCity = (r: { id: number; name: string; stateId: number; stateName: string }): CityRecord => ({
  id: r.id,
  name: r.name,
  state: { id: r.stateId, name: r.stateName },
});

// A city a user may pick: verified by an admin, or added (still pending) by that user.
const usableBy = (userId: number) => or(eq(enumCities.isAdminApproved, true), eq(enumCities.createdByUserId, userId));

export async function listStates(db: DbClient = getDb()): Promise<StateRecord[]> {
  return withSpan("db.strict_enum_states.listStates", async () => {
    return db
      .select({ id: strictEnumStates.id, name: strictEnumStates.name })
      .from(strictEnumStates)
      .orderBy(asc(strictEnumStates.name));
  }, { ...ATTRS, "db.sql.table": "strict_enum_states" });
}

export async function findStateById(id: number, db: DbClient = getDb()): Promise<StateRecord | undefined> {
  return withSpan("db.strict_enum_states.findStateById", async () => {
    const [row] = await db
      .select({ id: strictEnumStates.id, name: strictEnumStates.name })
      .from(strictEnumStates)
      .where(eq(strictEnumStates.id, id))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": "strict_enum_states" });
}

// Approved cities of the state + the ones `userId` added (pending), by name.
export async function listCitiesForState(stateId: number, userId: number, db: DbClient = getDb()): Promise<CityRecord[]> {
  return withSpan("db.enum_cities.listCitiesForState", async () => {
    const rows = await db
      .select(citySelection)
      .from(enumCities)
      .innerJoin(strictEnumStates, eq(strictEnumStates.id, enumCities.stateId))
      .where(and(eq(enumCities.stateId, stateId), usableBy(userId)))
      .orderBy(asc(enumCities.name));
    return rows.map(toCity);
  }, ATTRS);
}

// The city if `userId` may pick it (approved, or their own pending one); else undefined.
export async function findUsableCity(cityId: number, userId: number, db: DbClient = getDb()): Promise<CityRecord | undefined> {
  return withSpan("db.enum_cities.findUsableCity", async () => {
    const [row] = await db
      .select(citySelection)
      .from(enumCities)
      .innerJoin(strictEnumStates, eq(strictEnumStates.id, enumCities.stateId))
      .where(and(eq(enumCities.id, cityId), usableBy(userId)))
      .limit(1);
    return row && toCity(row);
  }, ATTRS);
}

export interface NewPendingCity {
  stateId: number;
  name: string;
  normalizedName: string;
  createdByUserId: number;
}

// The city with this normalized name in the state - created PENDING (not approved,
// no coordinates) when missing. Insert-if-missing then read: two trainers adding
// the same city at once end up on the same row (uq_enum_cities_state_id_normalized_name).
// An existing row is reused whoever added it, approved or not.
export async function findOrCreateCity(city: NewPendingCity, db: DbClient = getDb()): Promise<CityRecord> {
  return withSpan("db.enum_cities.findOrCreateCity", async () => {
    await db
      .insert(enumCities)
      .values({ ...city, isAdminApproved: false })
      .onConflictDoNothing({ target: [enumCities.stateId, enumCities.normalizedName] });
    const [row] = await db
      .select(citySelection)
      .from(enumCities)
      .innerJoin(strictEnumStates, eq(strictEnumStates.id, enumCities.stateId))
      .where(and(eq(enumCities.stateId, city.stateId), eq(enumCities.normalizedName, city.normalizedName)))
      .limit(1);
    return toCity(row!);
  }, ATTRS);
}

export async function listCountries(db: DbClient = getDb()): Promise<CountryRecord[]> {
  return withSpan("db.strict_enum_countries.listCountries", async () => {
    return db
      .select({ id: strictEnumCountries.id, name: strictEnumCountries.name })
      .from(strictEnumCountries)
      .orderBy(asc(strictEnumCountries.name));
  }, { ...ATTRS, "db.sql.table": "strict_enum_countries" });
}

export async function findCountryById(id: number, db: DbClient = getDb()): Promise<CountryRecord | undefined> {
  return withSpan("db.strict_enum_countries.findCountryById", async () => {
    const [row] = await db
      .select({ id: strictEnumCountries.id, name: strictEnumCountries.name })
      .from(strictEnumCountries)
      .where(eq(strictEnumCountries.id, id))
      .limit(1);
    return row;
  }, { ...ATTRS, "db.sql.table": "strict_enum_countries" });
}

// One country's states.
export async function listStatesByCountry(countryId: number, db: DbClient = getDb()): Promise<StateRecord[]> {
  return withSpan("db.strict_enum_states.listStatesByCountry", async () => {
    return db
      .select({ id: strictEnumStates.id, name: strictEnumStates.name })
      .from(strictEnumStates)
      .where(eq(strictEnumStates.countryId, countryId))
      .orderBy(asc(strictEnumStates.name));
  }, { ...ATTRS, "db.sql.table": "strict_enum_states" });
}
