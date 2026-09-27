import "dotenv/config";
import { DELIVERY_MODE } from "@trainerr/enums";
import { ADMIN_ROLES } from "@trainerr/permissions";
import { adminRoles, createDbClient, strictEnumDeliveryModes } from "../src";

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
    console.log("Seeded admin_roles and strict_enum_delivery_modes");
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
