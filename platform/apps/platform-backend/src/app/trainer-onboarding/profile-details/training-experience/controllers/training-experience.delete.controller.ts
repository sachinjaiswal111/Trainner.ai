import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { TrainingExperienceIdParamDto } from "../training-experience.dto";
import { deleteTrainingExperience } from "../services/training-experience.delete.service";

export const trainingExperienceDeleteController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as TrainingExperienceIdParamDto;
  await deleteTrainingExperience(req.userSession!.userId, id);
  new ApiSuccessResponse("Training experience removed", null).send(res);
});
