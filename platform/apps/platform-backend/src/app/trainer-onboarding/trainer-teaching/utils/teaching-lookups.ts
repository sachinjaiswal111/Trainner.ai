import { lookupsRepository, type DbClient, type SkillUsageRecord, type TeachingSkillRecord } from "@trainerr/dal";
import { AppError, BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, normalizeLookupName, type LookupChoice, type TeachingSkillInUse } from "@trainerr/types";

// The step 4 lists that pick from a lookup table (languages, training kinds, streams).
export type TeachingLookupKind = "languages" | "training-kinds" | "streams";

// A pick (an existing row id) or a typed name, turned into row ids in the SAME order. A typed name
// reuses the row with the same normalized name (approved or pending) or adds a PENDING one. An id must
// be approved or the caller's own pending row - a bare id from anywhere else is refused (400).
export async function resolveLookupChoices(
  kind: TeachingLookupKind,
  choices: LookupChoice[],
  userId: number,
  tx: DbClient,
): Promise<number[]> {
  const ids: number[] = [];
  for (const choice of choices) {
    if ("id" in choice) {
      const row = await lookupsRepository.findUsableLookup(kind, choice.id, userId, tx);
      if (!row) throw new BadRequestError("Pick a value from the list", API_ERROR_CODE.VALIDATION_FAILED);
      ids.push(row.id);
    } else {
      const row = await lookupsRepository.findOrCreatePending(
        kind,
        { name: choice.newName, normalizedName: normalizeLookupName(choice.newName), createdByUserId: userId },
        tx,
      );
      ids.push(row.id);
    }
  }
  return ids;
}

// The skill names of "Skills you can teach" -> enum_skills ids in the same order (find-or-add PENDING,
// like work and training skills). Names are already trimmed + de-duplicated by the DTO.
export async function resolveSkillIds(names: string[], userId: number, tx: DbClient): Promise<number[]> {
  const ids: number[] = [];
  for (const name of names) {
    const row = await lookupsRepository.findOrCreatePending(
      "skills",
      { name, normalizedName: normalizeLookupName(name), createdByUserId: userId },
      tx,
    );
    ids.push(row.id);
  }
  return ids;
}

// The 409 warning when a removed teaching skill is still used by entries of this trainer. errors[] =
// one item per skill with every entry that uses it, so the page can show exactly where to remove it.
export function teachingSkillInUse(removed: TeachingSkillRecord[], usages: SkillUsageRecord[]): AppError {
  const errors: TeachingSkillInUse[] = removed.flatMap((skill) => {
    const usedIn = usages.filter((u) => u.skillId === skill.skillId).map(({ section, title }) => ({ section, title }));
    return usedIn.length > 0 ? [{ skillName: skill.name, usedIn }] : [];
  });
  return new AppError(
    "This skill is still used in your entries - remove it there first",
    409,
    errors,
    API_ERROR_CODE.TEACHING_SKILL_IN_USE,
  );
}
