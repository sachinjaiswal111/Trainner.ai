import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listWorkExperiences } from "../services/work-experience.list.service";

export const workExperienceListController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Work experience", await listWorkExperiences(req.userSession!.userId)).send(res);
});
