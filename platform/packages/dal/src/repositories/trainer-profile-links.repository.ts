import { and, eq } from "drizzle-orm";
import { enumProfileLinkType, trainerProfileLinks } from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_profile_links" } as const;

// enum_profile_link_type.id by name (e.g. "linkedin", seeded by db:seed).
export async function findProfileLinkTypeIdByName(name: string, db: DbClient = getDb()): Promise<number | undefined> {
  return withSpan("db.enum_profile_link_type.findProfileLinkTypeIdByName", async () => {
    const [row] = await db
      .select({ id: enumProfileLinkType.id })
      .from(enumProfileLinkType)
      .where(eq(enumProfileLinkType.name, name))
      .limit(1);
    return row?.id;
  }, ATTRS);
}

export async function findProfileLinkUrl(trainerId: number, profileLinkTypeId: number, db: DbClient = getDb()): Promise<string | undefined> {
  return withSpan("db.trainer_profile_links.findProfileLinkUrl", async () => {
    const [row] = await db
      .select({ url: trainerProfileLinks.url })
      .from(trainerProfileLinks)
      .where(and(eq(trainerProfileLinks.trainerId, trainerId), eq(trainerProfileLinks.profileLinkTypeId, profileLinkTypeId)))
      .limit(1);
    return row?.url;
  }, ATTRS);
}

// ONE link per trainer + type: update it, or insert it the first time. Call
// inside a transaction holding the trainer row lock (no unique constraint backs it).
export async function upsertProfileLink(
  trainerId: number,
  profileLinkTypeId: number,
  url: string,
  db: DbClient = getDb(),
): Promise<void> {
  return withSpan("db.trainer_profile_links.upsertProfileLink", async () => {
    const updated = await db
      .update(trainerProfileLinks)
      .set({ url })
      .where(and(eq(trainerProfileLinks.trainerId, trainerId), eq(trainerProfileLinks.profileLinkTypeId, profileLinkTypeId)))
      .returning({ id: trainerProfileLinks.id });
    if (updated.length === 0) await db.insert(trainerProfileLinks).values({ trainerId, profileLinkTypeId, url });
  }, ATTRS);
}
