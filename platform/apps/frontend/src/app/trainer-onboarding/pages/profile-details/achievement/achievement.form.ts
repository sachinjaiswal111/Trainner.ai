import { z } from "zod";
import {
  ACHIEVEMENT_DESCRIPTION_MAX_LENGTH,
  achievementFieldsSchema,
  refineAchievementYear,
  type Achievement,
  type SaveAchievementDto,
} from "@trainerr/types";
import { proofFileError } from "../profile-details.form";

const YEAR = /^\d{4}$/;
const optionalText = (v: string) => (v.trim() === "" ? null : v.trim());

// Add/edit form. Year + details are "" while empty. proof = a NEW file (optional);
// removeProof = drop the saved one.
export const achievementFormSchema = z
  .object({
    title: achievementFieldsSchema.shape.title,
    awardedBy: achievementFieldsSchema.shape.awardedBy,
    year: z.string(),
    description: z
      .string()
      .trim()
      .max(ACHIEVEMENT_DESCRIPTION_MAX_LENGTH, `Keep it under ${ACHIEVEMENT_DESCRIPTION_MAX_LENGTH} characters`),
    proof: z.custom<File | null>(),
    removeProof: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.proof) {
      const error = proofFileError(v.proof);
      if (error) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["proof"], message: error });
    }
    const year = v.year.trim();
    if (year === "") return;
    if (!YEAR.test(year)) return ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["year"], message: "Enter the year (YYYY)" });
    refineAchievementYear({ year }, ctx);
  });
export type AchievementFormValues = z.infer<typeof achievementFormSchema>;

export function achievementFormValues(item?: Achievement): AchievementFormValues {
  return {
    title: item?.title ?? "",
    awardedBy: item?.awardedBy ?? "",
    year: item?.year ?? "",
    description: item?.description ?? "",
    proof: null,
    removeProof: false,
  };
}

// Only called with validated values.
export function toSaveAchievementDto(v: AchievementFormValues): SaveAchievementDto {
  return {
    title: v.title,
    awardedBy: v.awardedBy,
    year: optionalText(v.year),
    description: optionalText(v.description),
    removeProof: v.removeProof,
  };
}
