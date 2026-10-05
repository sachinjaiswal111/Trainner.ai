import { z } from "zod";
import { emailSchema } from "../common/email.schema";
import { otpSchema } from "../common/otp.schema";

// Admin sign-in step 2: email + the emailed OTP. Admins have no password login.
export const AdminloginDto = z.object({
  email: emailSchema,
  otp: otpSchema,
});
export type AdminLoginDto = z.infer<typeof AdminloginDto>;
