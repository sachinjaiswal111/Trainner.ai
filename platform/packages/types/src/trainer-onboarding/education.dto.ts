import { z } from "zod";
import { pgIntSchema } from "../common/pg-int.schema";
import { currentMonth, emptyToNull, formBoolean, type ProofFile } from "./profile-details.shared";

// Onboarding step 3 (Profile details) - "Education" section: a LIST of degrees
// (trainer_educations), highest first, each saved on its own under
// /trainer-onboarding/profile-details/educations, with ONE required proof (degree certificate /
// marksheet -> certificate_url). At least one entry is needed to continue (user decision).

export const EDUCATION_FIELD_MAX_LENGTH = 100;
export const EDUCATION_INSTITUTION_MAX_LENGTH = 150;
export const EDUCATION_MAX_ENTRIES = 10;
export const EDUCATION_MIN_YEAR = 1950;
// An ongoing degree's expected end may be up to this many years ahead.
export const EDUCATION_MAX_YEARS_AHEAD = 8;

// The grade's scale (trainer_educations.grade_type): the value is stored in `percentage`.
export const GRADE_TYPES = ["percentage", "cgpa"] as const;
export type GradeType = (typeof GRADE_TYPES)[number];
export const GRADE_TYPE_LABEL: Record<GradeType, string> = { percentage: "Percentage", cgpa: "CGPA (out of 10)" };
export const GRADE_MAX: Record<GradeType, number> = { percentage: 100, cgpa: 10 };

// The current year in INDIA time (same reason as currentMonth).
export const currentYear = () => Number(currentMonth().slice(0, 4));

const YEAR_REGEX = /^\d{4}$/;
const yearSchema = (message: string) => z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().regex(YEAR_REGEX, message));

// Optional text: missing or "" -> null.
const optionalText = (max: number, tooLong: string) =>
  z.preprocess((v) => (v === undefined ? null : emptyToNull(v)), z.string().trim().max(max, tooLong).nullable());

// The plain field object (no cross-field rules) - the FE form reuses its `.shape`.
export const educationFieldsSchema = z.object({
  degreeTypeId: pgIntSchema,
  fieldOfStudy: z
    .string()
    .trim()
    .min(2, "Enter your field of study")
    .max(EDUCATION_FIELD_MAX_LENGTH, "Field of study is too long"),
  specialization: optionalText(EDUCATION_FIELD_MAX_LENGTH, "Specialization is too long"),
  institution: z
    .string()
    .trim()
    .min(2, "Enter the college, university or school")
    .max(EDUCATION_INSTITUTION_MAX_LENGTH, "Name is too long"),
  startYear: yearSchema("Enter the year you started (YYYY)"),
  // Required when finished; optional "expected" year while ongoing.
  endYear: z.preprocess((v) => (v === undefined ? null : emptyToNull(v)), yearSchema("Enter the year (YYYY)").nullable()),
  isOngoing: formBoolean,
  gradeType: z.preprocess(
    (v) => (v === undefined ? null : emptyToNull(v)),
    z.enum(GRADE_TYPES, { errorMap: () => ({ message: "Choose percentage or CGPA" }) }).nullable(),
  ),
  // Multipart string -> number; missing or "" -> null.
  grade: z.preprocess(
    (v) => (v === undefined ? null : typeof v === "string" ? (v.trim() === "" ? null : Number(v.trim())) : v),
    z.number({ invalid_type_error: "Enter your grade as a number" }).positive("Enter your grade as a number").nullable(),
  ),
});

// Year + grade rules, shared by the API DTO and the FE form.
export function refineEducation(
  v: { startYear: string; endYear: string | null; isOngoing: boolean; gradeType: GradeType | null; grade: number | null },
  ctx: z.RefinementCtx,
): void {
  const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
  const now = currentYear();
  const start = Number(v.startYear);
  if (YEAR_REGEX.test(v.startYear)) {
    if (start < EDUCATION_MIN_YEAR) issue("startYear", `Enter a year after ${EDUCATION_MIN_YEAR}`);
    else if (start > now) issue("startYear", "The start can't be in the future");
  }
  if (v.endYear !== null && YEAR_REGEX.test(v.endYear)) {
    const end = Number(v.endYear);
    if (end < start) issue("endYear", "The end can't be before the start");
    else if (!v.isOngoing && end > now) issue("endYear", "Finished degrees can't end in the future - tick “I'm still studying”");
    else if (end > now + EDUCATION_MAX_YEARS_AHEAD) issue("endYear", "That's too far ahead");
  } else if (v.endYear === null && !v.isOngoing) {
    issue("endYear", "Enter the year you finished");
  }

  if (v.grade !== null && v.gradeType === null) issue("gradeType", "Choose percentage or CGPA");
  if (v.gradeType !== null && v.grade === null) issue("grade", "Enter your grade, or clear the grade type");
  if (v.gradeType !== null && v.grade !== null) {
    const max = GRADE_MAX[v.gradeType];
    if (v.grade > max) issue("grade", `${GRADE_TYPE_LABEL[v.gradeType]} can be at most ${max}`);
    else if (Math.round(v.grade * 100) !== v.grade * 100) issue("grade", "Use at most 2 decimals");
  }
}

// POST /educations and PUT /educations/:id - MULTIPART text fields (+ the `proof` file:
// required on POST, optional on PUT).
export const saveEducationDto = educationFieldsSchema.superRefine(refineEducation);
export type SaveEducationDto = z.infer<typeof saveEducationDto>;

// PUT/DELETE /educations/:id, POST /educations/:id/highest - path param.
export const educationIdParamDto = z.object({ id: pgIntSchema });
export type EducationIdParamDto = z.infer<typeof educationIdParamDto>;

// enum_degree_types row (B.Tech, MBA ...).
export interface DegreeTypeOption {
  id: number;
  name: string;
}

// One saved entry (GET list items, POST/PUT answer). The list is highest first.
export interface Education {
  id: number;
  degreeType: DegreeTypeOption;
  fieldOfStudy: string;
  specialization: string | null;
  institution: string;
  startYear: string;
  endYear: string | null;
  isOngoing: boolean;
  gradeType: GradeType | null;
  grade: number | null;
  // The first entry of the list = the trainer's highest degree.
  isHighest: boolean;
  proof: ProofFile;
}
