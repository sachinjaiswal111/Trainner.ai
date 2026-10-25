import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { UserOtpLoginDto } from "@trainerr/types";
import { loginWithOtp } from "../services/login.verify-otp.service";
import { setUserSessionCookie } from "../../utils/user-session";

// req.body is the DTO-PARSED body (validate() ran first). Never log it: it holds the code.
export const loginVerifyOtpController = asyncHandler(async (req, res) => {
  const user = await loginWithOtp(req.body as UserOtpLoginDto);
  setUserSessionCookie(res, user);
  new ApiSuccessResponse("Logged in", user).send(res);
});
