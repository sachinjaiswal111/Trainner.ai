import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getTeachingProfile } from "../services/teaching.get.service";

export const teachingGetController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Teaching profile", await getTeachingProfile(req.userSession!.userId)).send(res);
});
