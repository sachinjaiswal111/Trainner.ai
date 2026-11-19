import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTeachingSkillsDto } from "@trainerr/types";
import { saveTeachingSkills } from "../services/teaching-skills.save.service";

// req.body is DTO-parsed (validate(saveTeachingSkillsDto) ran first).
export const teachingSkillsSaveController = asyncHandler(async (req, res) => {
  const data = await saveTeachingSkills(req.userSession!.userId, req.body as SaveTeachingSkillsDto);
  new ApiSuccessResponse("Skills you can teach saved", data).send(res);
});
