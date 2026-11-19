import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveTrainingExperienceDto, type TrainingExperienceIdParamDto } from "../training-experience.dto";
import { updateTrainingExperience } from "../services/training-experience.update.service";

// req.params is DTO-parsed (validate(trainingExperienceIdParamDto, "params") ran first). The
// proof is OPTIONAL here: no file = keep the stored one. The temp file is always deleted.
export const trainingExperienceUpdateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveTrainingExperienceDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const { id } = req.params as unknown as TrainingExperienceIdParamDto;
    const data = await updateTrainingExperience({
      userId: req.userSession!.userId,
      id,
      fields: parsed.data,
      proof: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Training experience updated", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
