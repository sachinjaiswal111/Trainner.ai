import type { AchievementRecord, AchievementValues } from "@trainerr/dal";
import type { Achievement, SaveAchievementDto } from "@trainerr/types";
import { toProofFile } from "../../utils/proof-file";

const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");

// DTO -> row values ("Awarded by" is plain text, not a lookup; year -> Jan 1st).
export function buildAchievementValues(fields: SaveAchievementDto, proofKey: string | null): AchievementValues {
  return {
    title: collapseSpaces(fields.title),
    awardedBy: collapseSpaces(fields.awardedBy),
    dateOfAchievement: fields.year ? `${fields.year}-01-01` : null,
    description: fields.description,
    proofUrl: proofKey,
  };
}

// DB record -> API entity (date -> year, proof -> name + download link).
export async function toAchievement(r: AchievementRecord): Promise<Achievement> {
  return {
    id: r.id,
    title: r.title,
    awardedBy: r.awardedBy,
    year: r.dateOfAchievement ? r.dateOfAchievement.slice(0, 4) : null,
    description: r.description,
    proof: r.proofKey ? await toProofFile(r.proofKey) : null,
  };
}
