import "dotenv/config";
import { DELIVERY_MODE, PROFILE_LINK_TYPE } from "@trainerr/enums";
import { ADMIN_ROLES } from "@trainerr/permissions";
import { adminRoles, createDbClient, enumProfileLinkType, strictEnumDeliveryModes } from "../src";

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
    console.log("Seeded admin_roles, strict_enum_delivery_modes and enum_profile_link_type");
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
