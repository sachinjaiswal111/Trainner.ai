import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveWorkExperienceDto, type WorkExperienceIdParamDto } from "../work-experience.dto";
import { updateWorkExperience } from "../services/work-experience.update.service";

// req.params is DTO-parsed (validate(workExperienceIdParamDto, "params") ran first). The proof
// is OPTIONAL here: no file = keep the stored one. The temp file is always deleted.
export const workExperienceUpdateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveWorkExperienceDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const { id } = req.params as unknown as WorkExperienceIdParamDto;
    const data = await updateWorkExperience({
      userId: req.userSession!.userId,
      id,
      fields: parsed.data,
      proof: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Work experience updated", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
