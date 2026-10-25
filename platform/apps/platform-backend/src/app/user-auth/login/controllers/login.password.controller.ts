import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { UserPasswordLoginDto } from "@trainerr/types";
import { loginWithPassword } from "../services/login.password.service";
import { setUserSessionCookie } from "../../utils/user-session";

// req.body is the DTO-PARSED body (validate() ran first). Never log it: it holds the password.
export const loginPasswordController = asyncHandler(async (req, res) => {
  const user = await loginWithPassword(req.body as UserPasswordLoginDto);
  setUserSessionCookie(res, user);
  new ApiSuccessResponse("Logged in", user).send(res);
});
