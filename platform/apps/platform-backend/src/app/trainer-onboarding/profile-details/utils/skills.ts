import { lookupsRepository, type DbClient } from "@trainerr/dal";
import { normalizeLookupName } from "@trainerr/types";

// Inside a save transaction: the entry's skill NAMES (already trimmed + de-duplicated by the DTO)
// -> enum_skills ids, reusing the row with the same normalized name or adding a PENDING one
// (created_by_user_id = the trainer). Order is kept.
export async function resolveSkillIds(names: string[], userId: number, tx: DbClient): Promise<number[]> {
  const ids: number[] = [];
  for (const name of names) {
    const skill = await lookupsRepository.findOrCreatePending("skills", { name, normalizedName: normalizeLookupName(name), createdByUserId: userId }, tx);
    if (!ids.includes(skill.id)) ids.push(skill.id);
  }
  return ids;
}
