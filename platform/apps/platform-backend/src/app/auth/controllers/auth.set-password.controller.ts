import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SetPasswordDto } from "@trainerr/types";
import { setPassword } from "../services/auth.set-password.service";
import { setRefreshCookie } from "../utils/refresh-cookie";

export const setPasswordController = asyncHandler(async (req, res) => {
  const { session, refreshToken } = await setPassword(req.body as SetPasswordDto);
  setRefreshCookie(res, refreshToken);
  new ApiSuccessResponse("Password set", session).send(res);
});
