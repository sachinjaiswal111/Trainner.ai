import { z } from "zod";
import { ROLE_CATEGORY, enumValues, type RoleCategory } from "@trainerr/enums";
import { pgIntSchema } from "../common/pg-int.schema";
import { cityChoiceFields, refineCityChoice, type CityOption } from "./basic-info.dto";
import { emptyToNull, formBoolean, monthSchema, refinePeriod, skillsFieldSchema, type ProofFile, type SkillOption } from "./profile-details.shared";

// Onboarding step 3 (Profile details) - "Work experience" section: a LIST of jobs,
// freelance work or teaching roles, each saved on its own (per-item calls) under
// /trainer-onboarding/profile-details/work-experiences. Every field is required
// (user decision), including a PROOF file per entry (salary slip, offer letter, pay slip...).

export const WORK_TITLE_MAX_LENGTH = 100;
export const WORK_COMPANY_MAX_LENGTH = 100;
export const WORK_DESCRIPTION_MIN_LENGTH = 10;
export const WORK_DESCRIPTION_MAX_LENGTH = 500;
// At most this many entries per trainer (user decision).
export const WORK_EXPERIENCE_MAX_ENTRIES = 30;

// "What kind of role was it?" - labels for trainer_work_experiences.role_category.
export const ROLE_CATEGORY_LABEL: Record<RoleCategory, string> = {
  industry: "Industry role",
  training: "Training role",
  academic: "Academic / teaching role",
  other: "Other",
};

// The plain field object (no cross-field rules) - the FE form reuses its `.shape`.
export const workExperienceFieldsSchema = z.object({
  title: z.string().trim().min(2, "Enter your role or title").max(WORK_TITLE_MAX_LENGTH, "Title is too long"),
  company: z.string().trim().min(2, "Enter the company or organisation").max(WORK_COMPANY_MAX_LENGTH, "Name is too long"),
  roleCategory: z.enum(enumValues(ROLE_CATEGORY), { errorMap: () => ({ message: "Choose what kind of role it was" }) }),
  employmentTypeId: pgIntSchema,
  startMonth: monthSchema("started"),
  // null while isOngoing.
  endMonth: z.preprocess(emptyToNull, monthSchema("ended").nullable()),
  isOngoing: formBoolean,
  ...cityChoiceFields,
  description: z
    .string()
    .trim()
    .min(WORK_DESCRIPTION_MIN_LENGTH, "Add a line or two about what you did")
    .max(WORK_DESCRIPTION_MAX_LENGTH, `Keep it under ${WORK_DESCRIPTION_MAX_LENGTH} characters`),
  // 1..20 skills used in this role (JSON string in multipart).
  skills: skillsFieldSchema,
});

// POST /work-experiences and PUT /work-experiences/:id - MULTIPART text fields (+ the
// `proof` file, checked by the upload middleware: required on POST, optional on PUT).
export const saveWorkExperienceDto = workExperienceFieldsSchema.superRefine((v, ctx) => {
  refineCityChoice(v, ctx);
  refinePeriod(v, ctx);
});
export type SaveWorkExperienceDto = z.infer<typeof saveWorkExperienceDto>;

// PUT/DELETE /work-experiences/:id - path param.
export const workExperienceIdParamDto = z.object({ id: pgIntSchema });
export type WorkExperienceIdParamDto = z.infer<typeof workExperienceIdParamDto>;

// GET /countries/:countryId/states - path param.
export const countryIdParamDto = z.object({ countryId: pgIntSchema });
export type CountryIdParamDto = z.infer<typeof countryIdParamDto>;

// strict_enum_countries row.
export interface CountryOption {
  id: number;
  name: string;
}

// strict_enum_employment_types row (Full-time, Part-time ...).
export interface EmploymentTypeOption {
  id: number;
  name: string;
}

// One saved entry (GET list items, POST/PUT answer). The country is the city's
// state's country (only India today).
export interface WorkExperience {
  id: number;
  title: string;
  company: string;
  roleCategory: RoleCategory;
  employmentType: EmploymentTypeOption;
  startMonth: string;
  endMonth: string | null;
  isOngoing: boolean;
  city: CityOption;
  country: CountryOption;
  description: string;
  skills: SkillOption[];
  proof: ProofFile;
}
