import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getBasicInformation } from "../services/basic-information.get.service";

export const basicInformationGetController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Basic information", await getBasicInformation(req.userSession!.userId)).send(res);
});
