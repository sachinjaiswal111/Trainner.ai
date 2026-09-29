import { z } from "zod";
import { ADMIN_OTP_PURPOSES } from "@trainerr/enums";
import { phoneSchema } from "../common/phone.schema";

export const requestOtpDto = z.object({
  phone: phoneSchema,
  // Admin purposes only - trainer_auth has its own endpoint.
  purpose: z.enum(ADMIN_OTP_PURPOSES),
});
export type RequestOtpDto = z.infer<typeof requestOtpDto>;
