import { z } from "zod";
import { phoneSchema } from "../common/phone.schema";

export const loginDto = z.object({
  phone: phoneSchema,
  password: z.string().min(1).max(128),
});
export type LoginDto = z.infer<typeof loginDto>;
