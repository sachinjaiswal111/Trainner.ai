import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTeachingTrainingKindsDto } from "@trainerr/types";
import { saveTeachingTrainingKinds } from "../services/teaching-training-kinds.save.service";

export const teachingTrainingKindsSaveController = asyncHandler(async (req, res) => {
  const data = await saveTeachingTrainingKinds(req.userSession!.userId, req.body as SaveTeachingTrainingKindsDto);
  new ApiSuccessResponse("Kinds of training saved", data).send(res);
});
