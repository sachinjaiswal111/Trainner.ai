import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTeachingLanguagesDto } from "@trainerr/types";
import { saveTeachingLanguages } from "../services/teaching-languages.save.service";

export const teachingLanguagesSaveController = asyncHandler(async (req, res) => {
  const data = await saveTeachingLanguages(req.userSession!.userId, req.body as SaveTeachingLanguagesDto);
  new ApiSuccessResponse("Languages you teach in saved", data).send(res);
});
