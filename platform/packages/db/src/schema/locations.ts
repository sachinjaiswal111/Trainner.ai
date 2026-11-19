import { boolean, foreignKey, index, integer, numeric, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";
import { users } from "./users";

export const STRICT_ENUM_COUNTRIES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_strict_enum_countries_name", message: "A country with this name already exists" },
} as const;

export const strictEnumCountries = pgTable(
  "strict_enum_countries",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (t) => [unique(STRICT_ENUM_COUNTRIES_CONSTRAINTS.UQ_NAME.key).on(t.name)],
);

export const STRICT_ENUM_STATES_CONSTRAINTS = {
  UQ_COUNTRY_ID_NAME: { key: "uq_strict_enum_states_country_id_name", message: "This country already has a state with this name" },
} as const;

export const strictEnumStates = pgTable(
  "strict_enum_states",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    countryId: integer("country_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_strict_enum_states_country_id", columns: [t.countryId], foreignColumns: [strictEnumCountries.id] }),
    // Per country (not global): the seed can re-run safely and two countries may share a state name.
    unique(STRICT_ENUM_STATES_CONSTRAINTS.UQ_COUNTRY_ID_NAME.key).on(t.countryId, t.name),
    index("idx_strict_enum_states_country_id").on(t.countryId),
  ],
);

export const ENUM_CITIES_CONSTRAINTS = {
  UQ_STATE_ID_NORMALIZED_NAME: {
    key: "uq_enum_cities_state_id_normalized_name",
    message: "This state already has a city with this name",
  },
} as const;

// Canonical location entities. Online availability slots reference the
// canonical ONLINE city row; offline slots reference the actual city.
// A trainer whose city is not listed adds it: the row is created PENDING
// (is_admin_approved = false, no coordinates, created_by_user_id = the trainer)
// and used right away; an admin later approves it or merges it into an
// existing city (references re-pointed to the verified id).
export const enumCities = pgTable(
  "enum_cities",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    // Trimmed, lowercased, single-spaced name - finds an existing city before a new one is added.
    normalizedName: text("normalized_name").notNull(),
    stateId: integer("state_id").notNull(),
    // Deviation from schema.js (integer NOT NULL `lat`/`long`): decimal degrees,
    // NULL for user-added cities until an admin fills them in.
    latitude: numeric("latitude"),
    longitude: numeric("longitude"),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    // Addition beyond schema.js: who added a not-yet-listed city (null = seeded / admin-created).
    createdByUserId: integer("created_by_user_id"),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_enum_cities_state_id", columns: [t.stateId], foreignColumns: [strictEnumStates.id] }),
    foreignKey({ name: "fk_enum_cities_created_by_user_id", columns: [t.createdByUserId], foreignColumns: [users.id] }),
    // Unique per state, not globally: e.g. Aurangabad exists in Maharashtra and Bihar.
    unique(ENUM_CITIES_CONSTRAINTS.UQ_STATE_ID_NORMALIZED_NAME.key).on(t.stateId, t.normalizedName),
    index("idx_enum_cities_state_id").on(t.stateId),
    index("idx_enum_cities_created_by_user_id").on(t.createdByUserId),
  ],
);
