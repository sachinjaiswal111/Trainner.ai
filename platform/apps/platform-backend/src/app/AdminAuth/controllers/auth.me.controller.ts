import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getMe } from "../services/auth.me.service";

export const meController = asyncHandler(async (req, res) => {
  const me = await getMe(req.user!.userId);
  new ApiSuccessResponse("OK", me).send(res);
});
