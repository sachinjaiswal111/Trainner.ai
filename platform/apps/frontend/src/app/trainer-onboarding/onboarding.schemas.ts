import { z } from "zod";
import {
  ABOUT_MAX_LENGTH,
  NAME_MAX_LENGTH,
  emailSchema,
  passwordSchema,
  basicInfoFieldsSchema,
  newCityNameSchema,
  type BasicInfo,
  type CityOption,
  type SaveBasicInfoDto,
  type StateOption,
} from "@trainerr/types";
import { indianMobileSchema } from "@/lib/phone";

// FE form schemas (local by design); shared sub-schemas reused as-is.

// Step 1, before the code is sent: email + WhatsApp number + the login password.
export const verifyDetailsFormSchema = z.object({ email: emailSchema, mobile: indianMobileSchema, password: passwordSchema });
export type VerifyDetailsFormValues = z.infer<typeof verifyDetailsFormSchema>;

// The city field: picked from the state's list, or typed because it isn't listed (the
// API then adds it - reusing an existing one of the same name in that state).
export type CityChoice = { kind: "listed"; city: CityOption } | { kind: "new"; name: string };

// Form field for a CityChoice: required; a typed (new) name follows the API's rules
// (3-60 chars; letters, spaces, - and '). Shared by every section with a city.
export const cityChoiceFormField = () =>
  z.custom<CityChoice | null>().superRefine((c, ctx) => {
    if (!c) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose the city from the list, or add it" });
    } else if (c.kind === "new") {
      const issue = newCityNameSchema.safeParse(c.name).error?.issues[0];
      if (issue) ctx.addIssue({ code: z.ZodIssueCode.custom, message: issue.message });
    }
  });

// What the API needs for a chosen city: its id, or the state + the typed name.
export const toCityChoiceDto = (city: CityChoice, state: StateOption) =>
  city.kind === "listed" ? { cityId: city.city.id } : { stateId: state.id, newCityName: city.name };

// Step 3, Basic information. Plain strings in the form (no null); the city as a CityChoice
// (to show its label); state is picked first (filters the cities, and is sent with a new
// city); toSaveBasicInfoDto turns it into the API DTO.
export const basicInfoFormSchema = z.object({
  firstName: basicInfoFieldsSchema.shape.firstName,
  middleName: z.string().trim().max(NAME_MAX_LENGTH, "Middle name is too long"),
  lastName: basicInfoFieldsSchema.shape.lastName,
  state: z.custom<StateOption | null>().refine((s) => Boolean(s), "Select your state"),
  city: cityChoiceFormField(),
  headline: basicInfoFieldsSchema.shape.headline,
  about: z.string().trim().max(ABOUT_MAX_LENGTH, `Keep it under ${ABOUT_MAX_LENGTH} characters`),
});
export type BasicInfoFormValues = z.infer<typeof basicInfoFormSchema>;

export function basicInfoFormValues(saved: BasicInfo): BasicInfoFormValues {
  return {
    firstName: saved.firstName ?? "",
    middleName: saved.middleName ?? "",
    lastName: saved.lastName ?? "",
    state: saved.city?.state ?? null,
    city: saved.city ? { kind: "listed", city: saved.city } : null,
    headline: saved.headline ?? "",
    about: saved.about ?? "",
  };
}

// Only called with validated values (state + city are set).
export function toSaveBasicInfoDto(v: BasicInfoFormValues): SaveBasicInfoDto {
  return {
    firstName: v.firstName,
    middleName: v.middleName || null,
    lastName: v.lastName,
    ...toCityChoiceDto(v.city!, v.state!),
    headline: v.headline,
    about: v.about || null,
  };
}

