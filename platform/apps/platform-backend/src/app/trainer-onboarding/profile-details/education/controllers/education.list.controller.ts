import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listEducations } from "../services/education.list.service";

export const educationListController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Education", await listEducations(req.userSession!.userId)).send(res);
});
