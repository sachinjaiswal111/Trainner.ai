import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listTrainingExperiences } from "../services/training-experience.list.service";

export const trainingExperienceListController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Training experience", await listTrainingExperiences(req.userSession!.userId)).send(res);
});
