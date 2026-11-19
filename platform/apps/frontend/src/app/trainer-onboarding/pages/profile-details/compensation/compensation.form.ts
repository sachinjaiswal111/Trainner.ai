import { z } from "zod";
import { FEE_PER_DAY_MAX, FEE_PER_HOUR_MAX, type Compensation, type SaveCompensationDto } from "@trainerr/types";

// Empty = not given; else whole rupees 1..max (the API's rule). Commas are allowed while typing.
const rupees = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/[,\s]/g, ""))
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1), "Enter whole rupees, e.g. 2500")
    .refine((v) => v === "" || Number(v) <= max, `That's more than ₹${max.toLocaleString("en-IN")}`);

export const compensationFormSchema = z.object({
  perHour: rupees(FEE_PER_HOUR_MAX),
  perDay: rupees(FEE_PER_DAY_MAX),
  isNegotiable: z.boolean(),
});
export type CompensationFormValues = z.input<typeof compensationFormSchema>;
export type CompensationFormOutput = z.output<typeof compensationFormSchema>;

export const compensationFormValues = (c: Compensation): CompensationFormValues => ({
  perHour: c.perHour?.toString() ?? "",
  perDay: c.perDay?.toString() ?? "",
  isNegotiable: c.isNegotiable,
});

export const toSaveCompensationDto = (v: CompensationFormOutput): SaveCompensationDto => ({
  perHour: v.perHour === "" ? null : Number(v.perHour),
  perDay: v.perDay === "" ? null : Number(v.perDay),
  isNegotiable: v.isNegotiable,
});
