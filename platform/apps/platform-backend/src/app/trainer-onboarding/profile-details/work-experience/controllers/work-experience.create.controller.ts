import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, BadRequestError, ValidationError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";
import { saveWorkExperienceDto } from "../work-experience.dto";
import { createWorkExperience } from "../services/work-experience.create.service";

// req.file = the multer temp proof (verifyProofSignature already proved its content and set
// req.proofKind). The proof is REQUIRED here (the uploader treats it as optional for PUT).
// Whatever happens, the temp file is deleted before the response.
export const workExperienceCreateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveWorkExperienceDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);
    if (!file || !req.proofKind) {
      throw new BadRequestError("Attach a proof file (salary slip, offer letter, pay slip…)", API_ERROR_CODE.VALIDATION_FAILED);
    }

    const data = await createWorkExperience({
      userId: req.userSession!.userId,
      fields: parsed.data,
      proof: { path: file.path, originalName: file.originalname, kind: req.proofKind },
    });
    new ApiSuccessResponse("Work experience added", data).send(res, 201);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
