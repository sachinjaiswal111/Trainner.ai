import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RequestTrainerOtpDto } from "@trainerr/types";
import { env } from "../../../config/env.config";
import { requestTrainerOtp } from "../services/trainer-verification.request-otp.service";

// The console driver sends nothing - never tell the user it went to WhatsApp.
const SENT_MESSAGE =
  env.WHATSAPP_DRIVER === "console"
    ? "Development mode: the code was written to the server log, not sent on WhatsApp"
    : "A verification code has been sent on WhatsApp";

export const requestTrainerOtpController = asyncHandler(async (req, res) => {
  const data = await requestTrainerOtp(req.body as RequestTrainerOtpDto);
  new ApiSuccessResponse(SENT_MESSAGE, data).send(res);
});
