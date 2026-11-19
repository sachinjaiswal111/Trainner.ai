import { z } from "zod";
import { ROLE_CATEGORY, enumValues, type RoleCategory } from "@trainerr/enums";
import {
  ROLE_CATEGORY_LABEL,
  workExperienceFieldsSchema,
  type CountryOption,
  type EmploymentTypeOption,
  type SaveWorkExperienceDto,
  type StateOption,
  type WorkExperience,
} from "@trainerr/types";
import type { Option } from "../../../components/OptionSelect";
import { cityChoiceFormField, toCityChoiceDto } from "../../../onboarding.schemas";
import { refineFormPeriod, refineProof, required, skillsFormField } from "../profile-details.form";

// "What kind of role was it?" options, in enum order.
export const ROLE_CATEGORY_OPTIONS: Option<RoleCategory>[] = enumValues(ROLE_CATEGORY).map((id) => ({
  id,
  name: ROLE_CATEGORY_LABEL[id],
}));

// Add/edit form. Every field is required (user decision). Selects hold the chosen option
// object; endMonth is "" while empty / ongoing. Period rules = the API's (refinePeriod).
// proof = a NEW file: required when adding; when editing, null keeps the saved one.
export const workExperienceFormSchema = (hasSavedProof: boolean) =>
  z
    .object({
      title: workExperienceFieldsSchema.shape.title,
      company: workExperienceFieldsSchema.shape.company,
      roleCategory: required<Option<RoleCategory>>("Choose what kind of role it was"),
      employmentType: required<EmploymentTypeOption>("Choose the employment type"),
      startMonth: workExperienceFieldsSchema.shape.startMonth,
      endMonth: z.string(),
      isOngoing: z.boolean(),
      country: required<CountryOption>("Choose the country"),
      state: required<StateOption>("Select the state"),
      city: cityChoiceFormField(),
      description: workExperienceFieldsSchema.shape.description,
      skills: skillsFormField(),
      proof: z.custom<File | null>(),
    })
    .superRefine((v, ctx) => {
      refineProof(v.proof, hasSavedProof, "Upload a proof for this role", ctx);
      refineFormPeriod(v, ctx);
    });
export type WorkExperienceFormValues = z.infer<ReturnType<typeof workExperienceFormSchema>>;

export function workExperienceFormValues(item?: WorkExperience): WorkExperienceFormValues {
  if (!item) {
    return {
      title: "",
      company: "",
      roleCategory: null,
      employmentType: null,
      startMonth: "",
      endMonth: "",
      isOngoing: false,
      country: null,
      state: null,
      city: null,
      description: "",
      skills: [],
      proof: null,
    };
  }
  return {
    title: item.title,
    company: item.company,
    roleCategory: ROLE_CATEGORY_OPTIONS.find((o) => o.id === item.roleCategory) ?? null,
    employmentType: item.employmentType,
    startMonth: item.startMonth,
    endMonth: item.endMonth ?? "",
    isOngoing: item.isOngoing,
    country: item.country,
    state: item.city.state,
    city: { kind: "listed", city: item.city },
    description: item.description,
    skills: item.skills.map((s) => s.name),
    proof: null,
  };
}

// Only called with validated values (every select is set).
export function toSaveWorkExperienceDto(v: WorkExperienceFormValues): SaveWorkExperienceDto {
  return {
    title: v.title,
    company: v.company,
    roleCategory: v.roleCategory!.id,
    employmentTypeId: v.employmentType!.id,
    startMonth: v.startMonth,
    endMonth: v.isOngoing ? null : v.endMonth,
    isOngoing: v.isOngoing,
    ...toCityChoiceDto(v.city!, v.state!),
    description: v.description,
    skills: v.skills,
  };
}
