import { z } from "zod";
import {
  GRADE_TYPES,
  GRADE_TYPE_LABEL,
  educationFieldsSchema,
  refineEducation,
  type DegreeTypeOption,
  type Education,
  type GradeType,
  type SaveEducationDto,
} from "@trainerr/types";
import type { Option } from "../../../components/OptionSelect";
import { refineProof, required } from "../profile-details.form";

// "Grade type" options, in enum order.
export const GRADE_TYPE_OPTIONS: Option<GradeType>[] = GRADE_TYPES.map((id) => ({ id, name: GRADE_TYPE_LABEL[id] }));

const YEAR = /^\d{4}$/;
const toGrade = (v: string) => (v.trim() === "" ? null : Number(v.trim()));

// Add/edit form. Years and the grade are the inputs' text; selects hold the chosen option.
// Year + grade rules = the API's (refineEducation). proof = a NEW file: required when adding;
// when editing, null keeps the saved one.
export const educationFormSchema = (hasSavedProof: boolean) =>
  z
    .object({
      degreeType: required<DegreeTypeOption>("Choose your degree"),
      fieldOfStudy: educationFieldsSchema.shape.fieldOfStudy,
      specialization: z.string(),
      institution: educationFieldsSchema.shape.institution,
      startYear: z.string().trim().regex(YEAR, "Enter the year you started (YYYY)"),
      endYear: z.string(),
      isOngoing: z.boolean(),
      gradeType: z.custom<Option<GradeType> | null>(),
      grade: z.string(),
      proof: z.custom<File | null>(),
    })
    .superRefine((v, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
      const specialization = educationFieldsSchema.shape.specialization.safeParse(v.specialization);
      if (!specialization.success) issue("specialization", specialization.error.issues[0]!.message);
      refineProof(v.proof, hasSavedProof, "Upload your degree certificate or marksheet", ctx);

      const endYear = v.endYear.trim();
      if (endYear !== "" && !YEAR.test(endYear)) return issue("endYear", "Enter the year (YYYY)");
      const grade = toGrade(v.grade);
      if (grade !== null && (Number.isNaN(grade) || grade <= 0)) return issue("grade", "Enter your grade as a number");
      if (!YEAR.test(v.startYear.trim())) return; // the field itself already reports it
      refineEducation(
        { startYear: v.startYear.trim(), endYear: endYear || null, isOngoing: v.isOngoing, gradeType: v.gradeType?.id ?? null, grade },
        ctx,
      );
    });
export type EducationFormValues = z.infer<ReturnType<typeof educationFormSchema>>;

export function educationFormValues(item?: Education): EducationFormValues {
  if (!item) {
    return {
      degreeType: null,
      fieldOfStudy: "",
      specialization: "",
      institution: "",
      startYear: "",
      endYear: "",
      isOngoing: false,
      gradeType: null,
      grade: "",
      proof: null,
    };
  }
  return {
    degreeType: item.degreeType,
    fieldOfStudy: item.fieldOfStudy,
    specialization: item.specialization ?? "",
    institution: item.institution,
    startYear: item.startYear,
    endYear: item.endYear ?? "",
    isOngoing: item.isOngoing,
    gradeType: GRADE_TYPE_OPTIONS.find((o) => o.id === item.gradeType) ?? null,
    grade: item.grade === null ? "" : String(item.grade),
    proof: null,
  };
}

// Only called with validated values (the degree is set).
export function toSaveEducationDto(v: EducationFormValues): SaveEducationDto {
  return {
    degreeTypeId: v.degreeType!.id,
    fieldOfStudy: v.fieldOfStudy,
    specialization: v.specialization.trim() === "" ? null : v.specialization,
    institution: v.institution,
    startYear: v.startYear.trim(),
    endYear: v.endYear.trim() === "" ? null : v.endYear.trim(),
    isOngoing: v.isOngoing,
    gradeType: v.gradeType?.id ?? null,
    grade: toGrade(v.grade),
  };
}

// "2016 – 2020" / "2024 – 2026 (expected)" / "2024 – Present".
export function formatYears(e: Pick<Education, "startYear" | "endYear" | "isOngoing">): string {
  if (!e.endYear) return `${e.startYear} – Present`;
  return `${e.startYear} – ${e.endYear}${e.isOngoing ? " (expected)" : ""}`;
}

// "CGPA 8.1" / "78.5%".
export function formatGrade(e: Pick<Education, "gradeType" | "grade">): string | null {
  if (e.gradeType === null || e.grade === null) return null;
  return e.gradeType === "cgpa" ? `CGPA ${e.grade}` : `${e.grade}%`;
}
