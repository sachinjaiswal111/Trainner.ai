import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveEducationDto, type EducationIdParamDto } from "../education.dto";
import { updateEducation } from "../services/education.update.service";

// req.params is DTO-parsed (validate(educationIdParamDto, "params") ran first). The
// proof is OPTIONAL here: no file = keep the stored one. The temp file is always deleted.
export const educationUpdateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveEducationDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const { id } = req.params as unknown as EducationIdParamDto;
    const data = await updateEducation({
      userId: req.userSession!.userId,
      id,
      fields: parsed.data,
      proof: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Education updated", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
