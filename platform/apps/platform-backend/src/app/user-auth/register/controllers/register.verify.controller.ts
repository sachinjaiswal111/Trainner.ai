import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { RegisterVerifyDto } from "@trainerr/types";
import { verifyRegistration } from "../services/register.verify.service";
import { setUserSessionCookie } from "../../utils/user-session";

// req.body is the DTO-PARSED body (validate() ran first). Never log it: it
// holds the password and the code.
export const registerVerifyController = asyncHandler(async (req, res) => {
  const user = await verifyRegistration(req.body as RegisterVerifyDto);
  setUserSessionCookie(res, user);
  new ApiSuccessResponse("Registered", user).send(res, 201);
});
