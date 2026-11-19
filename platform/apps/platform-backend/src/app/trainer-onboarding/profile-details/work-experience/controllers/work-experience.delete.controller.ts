import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { WorkExperienceIdParamDto } from "../work-experience.dto";
import { deleteWorkExperience } from "../services/work-experience.delete.service";

export const workExperienceDeleteController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as WorkExperienceIdParamDto;
  await deleteWorkExperience(req.userSession!.userId, id);
  new ApiSuccessResponse("Work experience removed", null).send(res);
});
