import { z } from "zod";
import { pgIntSchema } from "../common/pg-int.schema";
import { currentYear } from "./education.dto";
import { emptyToNull, formBoolean, type ProofFile } from "./profile-details.shared";

// Onboarding step 3 (Profile details) - "Achievements" section (optional): a LIST of awards /
// recognitions (trainer_achievements), each saved on its own under
// /trainer-onboarding/profile-details/achievements. "Awarded by" is REQUIRED (user decision);
// the proof is an OPTIONAL uploaded file (proof_url).

export const ACHIEVEMENT_TITLE_MAX_LENGTH = 150;
export const ACHIEVEMENT_AWARDED_BY_MAX_LENGTH = 150;
export const ACHIEVEMENT_DESCRIPTION_MAX_LENGTH = 500;
export const ACHIEVEMENT_MAX_ENTRIES = 20;
export const ACHIEVEMENT_MIN_YEAR = 1950;

const YEAR_REGEX = /^\d{4}$/;

// The plain field object (no cross-field rules) - the FE form reuses its `.shape`.
export const achievementFieldsSchema = z.object({
  title: z.string().trim().min(2, "Enter the achievement").max(ACHIEVEMENT_TITLE_MAX_LENGTH, "Title is too long"),
  awardedBy: z
    .string()
    .trim()
    .min(2, "Enter who awarded it")
    .max(ACHIEVEMENT_AWARDED_BY_MAX_LENGTH, "Name is too long"),
  // Optional: missing or "" -> null.
  year: z.preprocess(
    (v) => (v === undefined ? null : emptyToNull(v)),
    z.string().trim().regex(YEAR_REGEX, "Enter the year (YYYY)").nullable(),
  ),
  description: z.preprocess(
    (v) => (v === undefined ? null : emptyToNull(v)),
    z
      .string()
      .trim()
      .max(ACHIEVEMENT_DESCRIPTION_MAX_LENGTH, `Keep it under ${ACHIEVEMENT_DESCRIPTION_MAX_LENGTH} characters`)
      .nullable(),
  ),
  // Edit only: "true" = delete the saved proof file (no new file sent).
  removeProof: formBoolean.default(false),
});

// Year rule, shared by the API DTO and the FE form.
export function refineAchievementYear(v: { year: string | null }, ctx: z.RefinementCtx): void {
  if (v.year === null || !YEAR_REGEX.test(v.year)) return;
  const year = Number(v.year);
  if (year < ACHIEVEMENT_MIN_YEAR) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["year"], message: `Enter a year after ${ACHIEVEMENT_MIN_YEAR}` });
  } else if (year > currentYear()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["year"], message: "The year can't be in the future" });
  }
}

// POST /achievements and PUT /achievements/:id - MULTIPART text fields (+ an optional `proof` file).
export const saveAchievementDto = achievementFieldsSchema.superRefine(refineAchievementYear);
export type SaveAchievementDto = z.infer<typeof saveAchievementDto>;

export const achievementIdParamDto = z.object({ id: pgIntSchema });
export type AchievementIdParamDto = z.infer<typeof achievementIdParamDto>;

// One saved entry (GET list items, POST/PUT answer). Newest year first (no year last).
export interface Achievement {
  id: number;
  title: string;
  awardedBy: string;
  year: string | null;
  description: string | null;
  proof: ProofFile | null;
}
