import { z } from "zod";

// Onboarding step 3 (Profile details) - "Your usual fee" card (optional, PRIVATE): the trainer's
// expected per-hour / per-day fee in whole rupees + "Open to negotiation"
// (trainer_expected_compensation, one row per trainer). GET / PUT
// /trainer-onboarding/profile-details/compensation. Never shown publicly.

export const FEE_PER_HOUR_MAX = 100_000;
export const FEE_PER_DAY_MAX = 1_000_000;

// null / missing = not given.
const rupees = (max: number, message: string) =>
  z
    .number({ invalid_type_error: message })
    .int("Use whole rupees")
    .min(1, message)
    .max(max, `That's more than ₹${max.toLocaleString("en-IN")}`)
    .nullish()
    .transform((v) => v ?? null);

// PUT /compensation (JSON).
export const saveCompensationDto = z.object({
  perHour: rupees(FEE_PER_HOUR_MAX, "Enter your fee per hour in rupees"),
  perDay: rupees(FEE_PER_DAY_MAX, "Enter your fee per day in rupees"),
  isNegotiable: z.boolean().default(false),
});
export type SaveCompensationDto = z.infer<typeof saveCompensationDto>;

// GET / PUT answer (nothing saved -> both null, not negotiable).
export interface Compensation {
  perHour: number | null;
  perDay: number | null;
  isNegotiable: boolean;
}
