import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getCompensation } from "../services/compensation.get.service";

export const compensationGetController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Your usual fee", await getCompensation(req.userSession!.userId)).send(res);
});
