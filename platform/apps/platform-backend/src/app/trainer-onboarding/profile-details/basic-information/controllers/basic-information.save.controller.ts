import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveBasicInfoDto } from "../basic-information.dto";
import { saveBasicInformation } from "../services/basic-information.save.service";

// req.file = the multer temp file, only when a photo was sent (verifyImageSignature
// already proved it's a real image and set req.imageKind). Whatever happens - bad
// fields, unknown city, S3 or DB failure - the temp file is deleted before the response.
export const basicInformationSaveController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveBasicInfoDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const data = await saveBasicInformation({
      userId: req.userSession!.userId,
      fields: parsed.data,
      photo: file && req.imageKind ? { path: file.path, kind: req.imageKind } : null,
    });
    // The onboarding step does NOT move here (step 3 has more sections) - no cookie re-issue.
    new ApiSuccessResponse("Basic information saved", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
