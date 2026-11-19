import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveAchievementDto } from "../achievement.dto";
import { createAchievement } from "../services/achievement.create.service";

// req.file = the OPTIONAL multer temp proof (verifyProofSignature already proved its content and
// set req.proofKind). Whatever happens, the temp file is deleted before the response.
export const achievementCreateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveAchievementDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const data = await createAchievement({
      userId: req.userSession!.userId,
      fields: parsed.data,
      proof: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Achievement added", data).send(res, 201);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
