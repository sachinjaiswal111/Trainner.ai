import { z } from "zod";
import { OTP_PURPOSE, enumValues } from "@trainerr/enums";
import { phoneSchema } from "../common/phone.schema";

export const requestOtpDto = z.object({
  phone: phoneSchema,
  purpose: z.enum(enumValues(OTP_PURPOSE)),
});
export type RequestOtpDto = z.infer<typeof requestOtpDto>;
