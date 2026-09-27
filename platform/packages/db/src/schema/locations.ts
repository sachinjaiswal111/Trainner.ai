import { boolean, foreignKey, index, integer, pgTable, serial, text, unique } from "drizzle-orm/pg-core";
import { timestamps } from "./_columns";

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
    index("idx_strict_enum_states_country_id").on(t.countryId),
  ],
);

export const ENUM_CITIES_CONSTRAINTS = {
  UQ_NAME: { key: "uq_enum_cities_name", message: "A city with this name already exists" },
  UQ_NORMALIZED_NAME: { key: "uq_enum_cities_normalized_name", message: "A city with this name already exists" },
} as const;

// Canonical location entities. Online availability slots reference the
// canonical ONLINE city row; offline slots reference the actual city.
export const enumCities = pgTable(
  "enum_cities",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    stateId: integer("state_id").notNull(),
    // NOTE: typed `integer` in schema.js - see "Still open" in the architecture skill.
    lat: integer("lat").notNull(),
    long: integer("long").notNull(),
    isAdminApproved: boolean("is_admin_approved").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_enum_cities_state_id", columns: [t.stateId], foreignColumns: [strictEnumStates.id] }),
    unique(ENUM_CITIES_CONSTRAINTS.UQ_NAME.key).on(t.name),
    unique(ENUM_CITIES_CONSTRAINTS.UQ_NORMALIZED_NAME.key).on(t.normalizedName),
    index("idx_enum_cities_state_id").on(t.stateId),
  ],
);
