import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveSignatureSpecializationDto } from "@trainerr/types";
import { saveSignatureSpecialization } from "../services/teaching-signature.save.service";

export const teachingSignatureSaveController = asyncHandler(async (req, res) => {
  const data = await saveSignatureSpecialization(req.userSession!.userId, req.body as SaveSignatureSpecializationDto);
  new ApiSuccessResponse("Signature specialization saved", data).send(res);
});
