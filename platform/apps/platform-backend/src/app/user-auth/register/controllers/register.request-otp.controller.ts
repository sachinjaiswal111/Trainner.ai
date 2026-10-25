import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RegisterRequestOtpDto } from "@trainerr/types";
import { env } from "../../../../config/env.config";
import { requestRegisterOtp } from "../services/register.request-otp.service";

// The console driver sends nothing - never tell the user it went to WhatsApp.
const SENT_MESSAGE =
  env.WHATSAPP_DRIVER === "console"
    ? "Development mode: the code was written to the server log, not sent on WhatsApp"
    : "A verification code has been sent on WhatsApp";

// req.body is the DTO-PARSED body (validate() ran first). Never log it: it holds the password.
export const registerRequestOtpController = asyncHandler(async (req, res) => {
  const data = await requestRegisterOtp(req.body as RegisterRequestOtpDto);
  new ApiSuccessResponse(SENT_MESSAGE, data).send(res);
});
