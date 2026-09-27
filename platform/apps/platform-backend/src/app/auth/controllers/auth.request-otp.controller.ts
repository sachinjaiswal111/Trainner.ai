import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RequestOtpDto } from "@trainerr/types";
import { requestOtp } from "../services/auth.request-otp.service";

export const requestOtpController = asyncHandler(async (req, res) => {
  await requestOtp(req.body as RequestOtpDto);
  // Identical response whether or not a code was sent (no enumeration).
  new ApiSuccessResponse("If this number is registered, a code has been sent on WhatsApp", null).send(res);
});
