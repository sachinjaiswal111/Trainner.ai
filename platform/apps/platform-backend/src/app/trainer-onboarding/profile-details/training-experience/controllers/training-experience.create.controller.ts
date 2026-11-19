import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, BadRequestError, ValidationError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";
import { saveTrainingExperienceDto } from "../training-experience.dto";
import { createTrainingExperience } from "../services/training-experience.create.service";

// req.file = the multer temp proof (verifyProofSignature already proved its content and set
// req.proofKind). The proof is REQUIRED here (the uploader treats it as optional for PUT).
// Whatever happens, the temp file is deleted before the response.
export const trainingExperienceCreateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveTrainingExperienceDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);
    if (!file || !req.proofKind) {
      throw new BadRequestError("Attach a proof file (certificate, letter, invoice, photo…)", API_ERROR_CODE.VALIDATION_FAILED);
    }

    const data = await createTrainingExperience({
      userId: req.userSession!.userId,
      fields: parsed.data,
      proof: { path: file.path, originalName: file.originalname, kind: req.proofKind },
    });
    new ApiSuccessResponse("Training experience added", data).send(res, 201);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
