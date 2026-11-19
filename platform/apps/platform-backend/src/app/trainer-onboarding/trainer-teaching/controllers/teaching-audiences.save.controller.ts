import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTeachingAudiencesDto } from "@trainerr/types";
import { saveTeachingAudiences } from "../services/teaching-audiences.save.service";

export const teachingAudiencesSaveController = asyncHandler(async (req, res) => {
  const data = await saveTeachingAudiences(req.userSession!.userId, req.body as SaveTeachingAudiencesDto);
  new ApiSuccessResponse("Whom you train saved", data).send(res);
});
