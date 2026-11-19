import { z } from "zod";
import {
  TRAINING_STUDENTS_MAX,
  trainingExperienceFieldsSchema,
  type DeliveryModeOption,
  type SaveTrainingExperienceDto,
  type TrainingExperience,
  type TrainingPlace,
} from "@trainerr/types";
import { refineFormPeriod, refineProof, required, skillsFormField } from "../profile-details.form";

// "online" -> "Online" (delivery modes are stored lowercase).
export const modeLabel = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

// Add/edit form. Selects hold the chosen option object; endMonth is "" while empty /
// ongoing; numberOfStudents is the input's text. Period rules = the API's (refinePeriod).
// proof = a NEW file: required when adding; when editing, null keeps the saved one.
export const trainingExperienceFormSchema = (hasSavedProof: boolean) =>
  z
    .object({
      place: z.custom<TrainingPlace>(),
      organisation: trainingExperienceFieldsSchema.shape.organisation,
      title: trainingExperienceFieldsSchema.shape.title,
      mode: required<DeliveryModeOption>("Choose online or offline"),
      startMonth: trainingExperienceFieldsSchema.shape.startMonth,
      endMonth: z.string(),
      isOngoing: z.boolean(),
      numberOfStudents: z
        .string()
        .trim()
        .regex(/^\d+$/, "Enter how many students you trained")
        .refine((v) => Number(v) >= 1, "Enter how many students you trained")
        .refine((v) => Number(v) <= TRAINING_STUDENTS_MAX, `That's more than ${TRAINING_STUDENTS_MAX.toLocaleString("en-IN")}`),
      description: z.string(),
      skills: skillsFormField(),
      proof: z.custom<File | null>(),
    })
    .superRefine((v, ctx) => {
      const description = trainingExperienceFieldsSchema.shape.description.safeParse(v.description);
      if (!description.success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["description"], message: description.error.issues[0]!.message });
      }
      refineProof(v.proof, hasSavedProof, "Upload a proof for this training", ctx);
      refineFormPeriod(v, ctx);
    });
export type TrainingExperienceFormValues = z.infer<ReturnType<typeof trainingExperienceFormSchema>>;

export function trainingExperienceFormValues(item?: TrainingExperience): TrainingExperienceFormValues {
  if (!item) {
    return {
      place: "institute",
      organisation: "",
      title: "",
      mode: null,
      startMonth: "",
      endMonth: "",
      isOngoing: false,
      numberOfStudents: "",
      description: "",
      skills: [],
      proof: null,
    };
  }
  return {
    place: item.place,
    organisation: item.organisation,
    title: item.title,
    mode: { id: item.mode.id, name: modeLabel(item.mode.name) },
    startMonth: item.startMonth,
    endMonth: item.endMonth ?? "",
    isOngoing: item.isOngoing,
    numberOfStudents: String(item.numberOfStudents),
    description: item.description ?? "",
    skills: item.skills.map((s) => s.name),
    proof: null,
  };
}

// Only called with validated values (every select is set).
export function toSaveTrainingExperienceDto(v: TrainingExperienceFormValues): SaveTrainingExperienceDto {
  return {
    place: v.place,
    organisation: v.organisation,
    title: v.title,
    modeId: v.mode!.id,
    startMonth: v.startMonth,
    endMonth: v.isOngoing ? null : v.endMonth,
    isOngoing: v.isOngoing,
    numberOfStudents: Number(v.numberOfStudents),
    description: v.description.trim() === "" ? null : v.description,
    skills: v.skills,
  };
}
