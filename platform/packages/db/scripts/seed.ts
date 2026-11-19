import "dotenv/config";
import { DELIVERY_MODE, PROFILE_LINK_TYPE } from "@trainerr/enums";
import { ADMIN_ROLES } from "@trainerr/permissions";
import { eq } from "drizzle-orm";
import {
  adminRoles,
  createDbClient,
  enumDegreeTypes,
  enumLanguages,
  enumProfileLinkType,
  strictEnumCountries,
  strictEnumDeliveryModes,
  strictEnumEmploymentTypes,
  strictEnumStates,
} from "../src";
import { DEGREE_TYPES } from "./data/degree-types";
import { TEACHING_LANGUAGES } from "./data/languages";
import { EMPLOYMENT_TYPES } from "./data/employment-types";
import { INDIA, INDIA_STATES, INDIA_UNION_TERRITORIES } from "./data/india";

// Idempotent seed of the fixed vocabularies the app cannot run without.
// Other strict_enum_* tables stay empty until their values are decided.
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const { db, close } = createDbClient(url);
  try {
    await db.insert(adminRoles).values(ADMIN_ROLES.map((name) => ({ name }))).onConflictDoNothing();
    await db
      .insert(strictEnumDeliveryModes)
      .values(Object.values(DELIVERY_MODE).map((name) => ({ name })))
      .onConflictDoNothing();
    // Link types the app writes itself (resume upload saves the LinkedIn profile).
    await db
      .insert(enumProfileLinkType)
      .values(Object.values(PROFILE_LINK_TYPE).map((name) => ({ name, isAdminApproved: true })))
      .onConflictDoNothing();
    // India + its states and union territories (uq on country name / (country_id, state name)).
    await db.insert(strictEnumCountries).values({ name: INDIA }).onConflictDoNothing();
    const [india] = await db.select({ id: strictEnumCountries.id }).from(strictEnumCountries).where(eq(strictEnumCountries.name, INDIA));
    await db
      .insert(strictEnumStates)
      .values([...INDIA_STATES, ...INDIA_UNION_TERRITORIES].map((name) => ({ name, countryId: india!.id })))
      .onConflictDoNothing();
    await db
      .insert(strictEnumEmploymentTypes)
      .values(EMPLOYMENT_TYPES.map((name) => ({ name })))
      .onConflictDoNothing();
    // Degree dropdown (approved: the app shows only approved degree types).
    await db
      .insert(enumDegreeTypes)
      .values(DEGREE_TYPES.map((name) => ({ name, isAdminApproved: true })))
      .onConflictDoNothing();
    // Teaching languages (approved). normalized_name = the same rule the API uses for lookups.
    await db
      .insert(enumLanguages)
      .values(TEACHING_LANGUAGES.map((name) => ({ name, normalizedName: name.trim().replace(/\s+/g, " ").toLowerCase(), isAdminApproved: true })))
      .onConflictDoNothing();
    console.log(
      "Seeded admin_roles, strict_enum_delivery_modes, enum_profile_link_type, strict_enum_countries (India), " +
        "strict_enum_states, strict_enum_employment_types, enum_degree_types and enum_languages",
    );
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
