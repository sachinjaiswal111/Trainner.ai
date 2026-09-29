import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { VerifyTrainerOtpDto } from "@trainerr/types";
import { verifyTrainerOtp } from "../services/trainer-verification.verify-otp.service";

export const verifyTrainerOtpController = asyncHandler(async (req, res) => {
  const data = await verifyTrainerOtp(req.body as VerifyTrainerOtpDto);
  new ApiSuccessResponse("WhatsApp number verified", data).send(res);
});
