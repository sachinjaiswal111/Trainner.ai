import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { EducationIdParamDto } from "../education.dto";
import { deleteEducation } from "../services/education.delete.service";

export const educationDeleteController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as EducationIdParamDto;
  await deleteEducation(req.userSession!.userId, id);
  new ApiSuccessResponse("Education removed", null).send(res);
});
