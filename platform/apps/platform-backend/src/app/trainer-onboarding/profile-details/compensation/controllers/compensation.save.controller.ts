import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveCompensationDto } from "../compensation.dto";
import { saveCompensation } from "../services/compensation.save.service";

// req.body is DTO-parsed (validate(saveCompensationDto) ran first).
export const compensationSaveController = asyncHandler(async (req, res) => {
  const data = await saveCompensation(req.userSession!.userId, req.body as SaveCompensationDto);
  new ApiSuccessResponse("Your usual fee saved", data).send(res);
});
