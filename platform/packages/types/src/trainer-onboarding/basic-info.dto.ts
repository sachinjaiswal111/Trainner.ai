import { z } from "zod";
import { pgIntSchema } from "../common/pg-int.schema";

// Onboarding step 3 (Profile details) - "Basic information" section: profile photo,
// name, base city, headline, about. Under /trainer-onboarding/profile-details:
//   GET + PUT /basic-information (PUT = ONE multipart request: text fields + optional `photo`)
//   GET /states, GET /states/:stateId/cities (the city picker)

// Profile photo: the FE crops to a square and uploads PHOTO_OUTPUT_PX x PHOTO_OUTPUT_PX JPEG.
export const PROFILE_PHOTO_MAX_MB = 5; // limit for the ORIGINAL file the trainer picks (FE)
export const PROFILE_PHOTO_UPLOAD_MAX_MB = 2; // limit for the uploaded (cropped) file (API)
export const PROFILE_PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PROFILE_PHOTO_FILE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;
export const PROFILE_PHOTO_OUTPUT_PX = 512;

export const NAME_MAX_LENGTH = 50;
export const HEADLINE_MAX_LENGTH = 120;
// 250 (user decision): fits the uploader's 2 KB per-field limit even in non-Latin scripts.
export const ABOUT_MAX_LENGTH = 250;

export const CITY_NAME_MIN_LENGTH = 3;
export const CITY_NAME_MAX_LENGTH = 60;

const nameSchema = (label: string) =>
  z.string().trim().min(1, `Enter your ${label}`).max(NAME_MAX_LENGTH, `${label} is too long`);

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

// An omitted field or "" (empty form field) both count as not given (null).
const optionalText = (max: number, tooLong: string) =>
  z.preprocess(
    (v) => (v === undefined || (typeof v === "string" && v.trim() === "") ? null : v),
    z.string().trim().max(max, tooLong).nullable(),
  );

// Trimmed + single-spaced - the form a new city is stored with.
const collapseSpaces = (s: string) => s.trim().replace(/\s+/g, " ");

// enum_cities.normalized_name: finds an existing city before a new one is added.
export const normalizeCityName = (name: string) => collapseSpaces(name).toLowerCase();

// A city the trainer adds because it isn't listed: letters, spaces, - and ' only,
// starting and ending with a letter (e.g. "Sri Ganganagar", "Kanyakumari").
export const newCityNameSchema = z
  .string()
  .transform(collapseSpaces)
  .pipe(
    z
      .string()
      .min(CITY_NAME_MIN_LENGTH, `City name must be at least ${CITY_NAME_MIN_LENGTH} characters`)
      .max(CITY_NAME_MAX_LENGTH, `City name must be at most ${CITY_NAME_MAX_LENGTH} characters`)
      .regex(/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/, "Use letters, spaces, - or ' only"),
  );

// A city field = EITHER `cityId` (picked from the state's list) OR `stateId` + `newCityName`
// (not listed - the backend reuses a same-name city of that state or adds an unverified one).
// Spread into an object schema + run refineCityChoice in its superRefine. Shared by every
// section with a city (basic information, work experience...).
export const cityChoiceFields = {
  cityId: z.preprocess(emptyToUndefined, pgIntSchema.optional()),
  stateId: z.preprocess(emptyToUndefined, pgIntSchema.optional()),
  newCityName: z.preprocess(emptyToUndefined, newCityNameSchema.optional()),
};

export function refineCityChoice(
  v: { cityId?: number; stateId?: number; newCityName?: string },
  ctx: z.RefinementCtx,
): void {
  const picked = v.cityId !== undefined;
  const adding = v.stateId !== undefined || v.newCityName !== undefined;
  if (picked === adding) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["cityId"], message: "Choose a city from the list, or add your city" });
  } else if (adding && v.stateId === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["stateId"], message: "Select your state" });
  } else if (adding && v.newCityName === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["newCityName"], message: "Enter your city name" });
  }
}

// PUT /trainer-onboarding/profile-details/basic-information - multipart text fields
// (numbers arrive as strings, hence pgIntSchema's coerce). The optional `photo` file
// is checked by the upload middleware. City = cityChoiceFields.
// The plain field object (no cross-field rule) - the FE form reuses its `.shape`.
export const basicInfoFieldsSchema = z.object({
  firstName: nameSchema("first name"),
  middleName: optionalText(NAME_MAX_LENGTH, "Middle name is too long"),
  lastName: nameSchema("last name"),
  ...cityChoiceFields,
  headline: z
    .string()
    .trim()
    .min(10, "Add a short headline (at least 10 characters)")
    .max(HEADLINE_MAX_LENGTH, `Keep it under ${HEADLINE_MAX_LENGTH} characters`),
  about: optionalText(ABOUT_MAX_LENGTH, `Keep it under ${ABOUT_MAX_LENGTH} characters`),
});

export const saveBasicInfoDto = basicInfoFieldsSchema.superRefine(refineCityChoice);
export type SaveBasicInfoDto = z.infer<typeof saveBasicInfoDto>;

// GET /trainer-onboarding/profile-details/states/:stateId/cities - path param.
export const stateIdParamDto = z.object({ stateId: pgIntSchema });
export type StateIdParamDto = z.infer<typeof stateIdParamDto>;

// strict_enum_states row (India's 28 states + 8 union territories).
export interface StateOption {
  id: number;
  name: string;
}

// enum_cities row with its state. A city the trainer added (not verified yet) looks
// the same - it is not flagged to the trainer (user decision).
export interface CityOption {
  id: number;
  name: string;
  state: StateOption;
}

// The saved photo: short-lived signed link that DISPLAYS the image (inline).
export interface ProfilePhoto {
  url: string;
  urlExpiresInSeconds: number;
}

// Response of GET + PUT basic-information. Every field null = nothing saved yet
// (the resume parser may prefill some of them later).
export interface BasicInfo {
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  city: CityOption | null;
  headline: string | null;
  about: string | null;
  photo: ProfilePhoto | null;
}
