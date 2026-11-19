import { z } from "zod";
import { pgIntSchema } from "../common/pg-int.schema";
import { emptyToNull, formBoolean, monthSchema, refinePeriod, skillsFieldSchema, type ProofFile, type SkillOption } from "./profile-details.shared";

// Onboarding step 3 (Profile details) - "Training experience" section: a LIST of trainings
// the trainer delivered at a college/institute or a company (trainer_trainings_delivered),
// each saved on its own under /trainer-onboarding/profile-details/training-experiences, with
// ONE required proof file per entry (stored in trainer_trainings_delivered_urls). Plus the
// self-declared totals (trainer_stats) at GET/PUT /training-experiences/stats.

export const TRAINING_TITLE_MAX_LENGTH = 100;
export const TRAINING_ORGANISATION_MAX_LENGTH = 150;
export const TRAINING_DESCRIPTION_MAX_LENGTH = 500;
export const TRAINING_STUDENTS_MAX = 100_000;
// At most this many entries per trainer (same as work experience).
export const TRAINING_EXPERIENCE_MAX_ENTRIES = 30;
// Upper bound for the self-declared totals (sessions / students).
export const TRAINING_TOTAL_MAX = 10_000_000;

// Where it was delivered -> is_delivered_at_institute / is_delivered_at_company, and whether
// the name is an enum_institutions or an enum_companies row.
export const TRAINING_PLACES = ["institute", "company"] as const;
export type TrainingPlace = (typeof TRAINING_PLACES)[number];
export const TRAINING_PLACE_LABEL: Record<TrainingPlace, string> = {
  institute: "College / institute",
  company: "Company",
};

// A whole number from a multipart string ("" / missing -> the given message).
const formCount = (message: string, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() !== "" ? Number(v.trim()) : v),
    z
      .number({ invalid_type_error: message, required_error: message })
      .int(message)
      .min(1, message)
      .max(max, `That's more than ${max.toLocaleString("en-IN")}`),
  );

// The plain field object (no cross-field rules) - the FE form reuses its `.shape`.
export const trainingExperienceFieldsSchema = z.object({
  place: z.enum(TRAINING_PLACES, { errorMap: () => ({ message: "Choose where you delivered it" }) }),
  organisation: z
    .string()
    .trim()
    .min(2, "Enter the college, institute or company")
    .max(TRAINING_ORGANISATION_MAX_LENGTH, "Name is too long"),
  title: z.string().trim().min(2, "Enter what the training was about").max(TRAINING_TITLE_MAX_LENGTH, "Title is too long"),
  modeId: pgIntSchema,
  startMonth: monthSchema("started"),
  // null while isOngoing.
  endMonth: z.preprocess(emptyToNull, monthSchema("ended").nullable()),
  isOngoing: formBoolean,
  numberOfStudents: formCount("Enter how many students you trained", TRAINING_STUDENTS_MAX),
  // Optional: missing or "" -> null.
  description: z.preprocess(
    (v) => (v === undefined ? null : emptyToNull(v)),
    z.string().trim().max(TRAINING_DESCRIPTION_MAX_LENGTH, `Keep it under ${TRAINING_DESCRIPTION_MAX_LENGTH} characters`).nullable(),
  ),
  // 1..20 skills taught in this training (JSON string in multipart).
  skills: skillsFieldSchema,
});

// POST /training-experiences and PUT /training-experiences/:id - MULTIPART text fields (+ the
// `proof` file, checked by the upload middleware: required on POST, optional on PUT).
export const saveTrainingExperienceDto = trainingExperienceFieldsSchema.superRefine(refinePeriod);
export type SaveTrainingExperienceDto = z.infer<typeof saveTrainingExperienceDto>;

// PUT/DELETE /training-experiences/:id - path param.
export const trainingExperienceIdParamDto = z.object({ id: pgIntSchema });
export type TrainingExperienceIdParamDto = z.infer<typeof trainingExperienceIdParamDto>;

// strict_enum_delivery_modes row (online, offline).
export interface DeliveryModeOption {
  id: number;
  name: string;
}

// One saved entry (GET list items, POST/PUT answer).
export interface TrainingExperience {
  id: number;
  place: TrainingPlace;
  organisation: string; // enum_institutions / enum_companies name
  title: string;
  mode: DeliveryModeOption;
  startMonth: string;
  endMonth: string | null;
  isOngoing: boolean;
  numberOfStudents: number;
  description: string | null;
  skills: SkillOption[];
  // Always set for entries added via the API; null only if one was stored without a proof.
  proof: ProofFile | null;
}

// PUT /training-experiences/stats (JSON) - both optional; null / missing = not given.
const totalSchema = (message: string) =>
  z
    .number({ invalid_type_error: message })
    .int(message)
    .min(1, message)
    .max(TRAINING_TOTAL_MAX, `That's more than ${TRAINING_TOTAL_MAX.toLocaleString("en-IN")}`)
    .nullish()
    .transform((v) => v ?? null);

export const saveTrainingStatsDto = z.object({
  totalSessionsDelivered: totalSchema("Enter a whole number of sessions"),
  totalStudentsTrained: totalSchema("Enter a whole number of students"),
});
export type SaveTrainingStatsDto = z.infer<typeof saveTrainingStatsDto>;

// GET / PUT /training-experiences/stats answer (trainer_stats; nothing saved yet -> both null).
export interface TrainingStats {
  totalSessionsDelivered: number | null;
  totalStudentsTrained: number | null;
}
