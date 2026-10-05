import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { AdminLoginDto} from "@trainerr/types";
import { login } from "../services/auth.login.service";
import { setRefreshCookie } from "../utils/refresh-cookie";

export const loginController = asyncHandler(async (req, res) => {
  const { session, refreshToken } = await login(req.body as AdminLoginDto);
  setRefreshCookie(res, refreshToken);
  new ApiSuccessResponse("Logged in", session).send(res);
});
