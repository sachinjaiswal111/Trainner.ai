import { AUDIENCE_TYPE, enumValues, type AudienceType } from "@trainerr/enums";
import { z } from "zod";
import { SKILL_NAME_MAX_LENGTH, normalizeLookupName } from "./profile-details.shared";
import type { LookupOption } from "./lookup-search.dto";

// Onboarding step 4 "Teaching" - the trainer's teaching profile (what colleges search by).
// Every section is saved on its own (GET the whole profile, PUT one section at a time). Step 4's
// "Continue" = POST /trainer-onboarding/trainer-teaching/complete (see TEACHING_NEXT_STEP).

export const TEACHING_SKILLS_MAX = 30;
export const TEACHING_LOOKUPS_MAX = 20; // languages, training kinds, streams
export const LOOKUP_NAME_MAX_LENGTH = 100;
export const SIGNATURE_SPECIALIZATION_MAX_LENGTH = 200;
export const TEACHING_PROFICIENCY_MIN = 1;
export const TEACHING_PROFICIENCY_MAX = 5;

// --- Requests ---------------------------------------------------------------

// PUT /teaching/skills - the whole "Skills you can teach" list (replace). Names are picked from
// the skills search or typed (the API reuses the same-normalized-name enum_skills row or adds a
// PENDING one). Duplicates (same normalized name) are dropped, keeping the first.
export const teachingSkillInputSchema = z.object({
  skillName: z
    .string()
    .trim()
    .min(1, "A skill can't be empty")
    .max(SKILL_NAME_MAX_LENGTH, `Keep each skill under ${SKILL_NAME_MAX_LENGTH} characters`),
  proficiencyLevel: z
    .number({ invalid_type_error: "Choose how confident you are (1 to 5)" })
    .int("Choose how confident you are (1 to 5)")
    .min(TEACHING_PROFICIENCY_MIN, "Choose how confident you are (1 to 5)")
    .max(TEACHING_PROFICIENCY_MAX, "Choose how confident you are (1 to 5)"),
});
export const saveTeachingSkillsDto = z.object({
  skills: z
    .array(teachingSkillInputSchema)
    .max(TEACHING_SKILLS_MAX, `Add up to ${TEACHING_SKILLS_MAX} skills`)
    .transform((items) => {
      const seen = new Set<string>();
      return items.filter((item) => {
        const key = normalizeLookupName(item.skillName);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }),
});
export type SaveTeachingSkillsDto = z.infer<typeof saveTeachingSkillsDto>;

// PUT /teaching/audiences - whom the trainer trains: the audience types picked (replace).
export const saveTeachingAudiencesDto = z.object({
  audienceTypes: z
    .array(z.enum(enumValues(AUDIENCE_TYPE)))
    .transform((types) => [...new Set(types)]),
});
export type SaveTeachingAudiencesDto = z.infer<typeof saveTeachingAudiencesDto>;

// A pick from a lookup list: an existing row (`id`, approved or the caller's own pending one), or a
// typed name the API resolves (an existing same-normalized-name row is reused, else a PENDING one).
export const lookupChoiceSchema = z.union([
  z.object({ id: z.number().int().positive() }).strict(),
  z.object({ newName: z.string().trim().min(1, "Type a name").max(LOOKUP_NAME_MAX_LENGTH) }).strict(),
]);
export type LookupChoice = z.infer<typeof lookupChoiceSchema>;

// Keeps the first of each pick: same id, or same normalized typed name.
function dedupeChoices(choices: LookupChoice[]): LookupChoice[] {
  const seen = new Set<string>();
  return choices.filter((c) => {
    const key = "id" in c ? `id:${c.id}` : `name:${normalizeLookupName(c.newName)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const lookupChoicesField = z.array(lookupChoiceSchema).max(TEACHING_LOOKUPS_MAX, `Pick up to ${TEACHING_LOOKUPS_MAX}`).transform(dedupeChoices);

// PUT /teaching/languages - the languages the trainer teaches in (replace). No level: the row is the answer.
export const saveTeachingLanguagesDto = z.object({ languages: lookupChoicesField });
export type SaveTeachingLanguagesDto = z.infer<typeof saveTeachingLanguagesDto>;

// PUT /teaching/training-kinds - the kinds of training the trainer runs (replace).
export const saveTeachingTrainingKindsDto = z.object({ trainingKinds: lookupChoicesField });
export type SaveTeachingTrainingKindsDto = z.infer<typeof saveTeachingTrainingKindsDto>;

// PUT /teaching/streams - the streams the trainer teaches (replace).
export const saveTeachingStreamsDto = z.object({ streams: lookupChoicesField });
export type SaveTeachingStreamsDto = z.infer<typeof saveTeachingStreamsDto>;

// PUT /teaching/signature-specialization - one sentence; "" (or missing) clears it.
export const saveSignatureSpecializationDto = z.object({
  signatureSpecialization: z
    .string()
    .trim()
    .max(SIGNATURE_SPECIALIZATION_MAX_LENGTH, `Keep it under ${SIGNATURE_SPECIALIZATION_MAX_LENGTH} characters`)
    .nullish()
    .transform((v) => (v ? v : null)),
});
export type SaveSignatureSpecializationDto = z.infer<typeof saveSignatureSpecializationDto>;

// --- Responses --------------------------------------------------------------

// One "Skills you can teach" row (trainer_skills joined to enum_skills).
export interface TeachingSkill {
  skillId: number;
  name: string;
  proficiencyLevel: number; // 1..5
}

// GET /trainer-onboarding/trainer-teaching (also reused by the step 7 preview).
export interface TeachingProfile {
  skills: TeachingSkill[];
  audienceTypes: AudienceType[];
  languages: LookupOption[];
  trainingKinds: LookupOption[];
  streams: LookupOption[];
  signatureSpecialization: string | null;
}

// Where a teaching skill is still used (the warning shown when it is removed while in use).
export const TEACHING_USAGE_SECTIONS = ["work-experience", "training-experience", "education", "certification", "achievement"] as const;
export type TeachingUsageSection = (typeof TEACHING_USAGE_SECTIONS)[number];

// One `errors[]` item of a TEACHING_SKILL_IN_USE conflict (HTTP 409): the skill and every entry
// that still uses it. The trainer removes the skill from those entries first.
export interface TeachingSkillInUse {
  skillName: string;
  usedIn: { section: TeachingUsageSection; title: string }[];
}

// --- Continue ---------------------------------------------------------------

// Step 4 -> 5 (POST /trainer-onboarding/trainer-teaching/complete). Required (suggested in the
// design review, confirmed by the user): at least one teaching skill and one audience. Languages,
// training kinds, streams and the signature line are optional.
export const TEACHING_NEXT_STEP = 5;
export const TEACHING_REQUIRED_SECTIONS = ["teaching-skills", "audiences"] as const;
export type TeachingRequiredSection = (typeof TEACHING_REQUIRED_SECTIONS)[number];

export interface CompleteTeachingResult {
  onboardingStep: number;
}
