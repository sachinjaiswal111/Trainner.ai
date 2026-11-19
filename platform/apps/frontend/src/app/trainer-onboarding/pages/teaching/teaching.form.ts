import type { TeachingSkill, TeachingUsageSection } from "@trainerr/types";
import { AUDIENCE_TYPE, type AudienceType } from "@trainerr/enums";

// One row of "Skills you can teach" while the page is being edited. proficiencyLevel is null until the
// trainer picks a level (Save stays off until every row has one).
export interface SkillRow {
  name: string;
  proficiencyLevel: number | null;
}

export const rowsFromSaved = (skills: TeachingSkill[]): SkillRow[] =>
  skills.map((s) => ({ name: s.name, proficiencyLevel: s.proficiencyLevel }));

// Same skills at the same levels, in any order (the server sorts by name; the page keeps picking order).
export function sameRows(rows: SkillRow[], saved: TeachingSkill[]): boolean {
  if (rows.length !== saved.length) return false;
  const savedLevels = new Map(saved.map((s) => [s.name, s.proficiencyLevel]));
  return rows.every((r) => savedLevels.has(r.name) && savedLevels.get(r.name) === r.proficiencyLevel);
}

// The screen labels of the audience types (codes are stable, see AUDIENCE_TYPE).
export const AUDIENCE_OPTIONS: { value: AudienceType; label: string }[] = [
  { value: AUDIENCE_TYPE.K12, label: "K-12" },
  { value: AUDIENCE_TYPE.UG, label: "Undergraduates" },
  { value: AUDIENCE_TYPE.PG, label: "Post-graduates" },
  { value: AUDIENCE_TYPE.WORKING_PROFESSIONALS, label: "Working professionals" },
];

// Where a skill is still used (the "remove it there first" warning).
export const SKILL_SECTION_LABEL: Record<TeachingUsageSection, string> = {
  "work-experience": "Work experience",
  "training-experience": "Training",
  education: "Education",
  certification: "Certification",
  achievement: "Achievement",
};
