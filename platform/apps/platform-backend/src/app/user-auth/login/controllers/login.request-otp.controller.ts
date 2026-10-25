import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RequestUserOtpDto } from "@trainerr/types";
import { env } from "../../../../config/env.config";
import { requestLoginOtp } from "../services/login.request-otp.service";

// The console driver sends nothing - never tell the user it went to WhatsApp.
const SENT_MESSAGE =
  env.WHATSAPP_DRIVER === "console"
    ? "Development mode: the code was written to the server log, not sent on WhatsApp"
    : "A sign-in code has been sent on WhatsApp";

export const loginRequestOtpController = asyncHandler(async (req, res) => {
  const data = await requestLoginOtp(req.body as RequestUserOtpDto);
  new ApiSuccessResponse(SENT_MESSAGE, data).send(res);
});
