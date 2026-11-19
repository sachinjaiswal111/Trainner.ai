import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { EducationIdParamDto } from "../education.dto";
import { makeHighestEducation } from "../services/education.make-highest.service";

export const educationMakeHighestController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as EducationIdParamDto;
  new ApiSuccessResponse("Highest degree updated", await makeHighestEducation(req.userSession!.userId, id)).send(res);
});
