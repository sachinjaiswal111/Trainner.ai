import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RequestOtpDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { requestOtp } from "../services/auth.request-otp.service";

// Identical response whether or not a code was sent (no enumeration). The
// console driver emails nothing - never say it was emailed.
const SENT_MESSAGE =
  env.EMAIL_DRIVER === "console"
    ? "Development mode: if this email belongs to an admin, the code was written to the server log, not emailed"
    : "If this email belongs to an admin, a sign-in code has been sent";

export const requestOtpController = asyncHandler(async (req, res) => {
  const data = await requestOtp(req.body as RequestOtpDto);
  new ApiSuccessResponse(SENT_MESSAGE, data).send(res);
});
