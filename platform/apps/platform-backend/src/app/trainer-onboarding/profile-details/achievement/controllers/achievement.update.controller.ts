import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveAchievementDto, type AchievementIdParamDto } from "../achievement.dto";
import { updateAchievement } from "../services/achievement.update.service";

// req.params is DTO-parsed. Proof: a new file replaces the saved one; none keeps it unless
// removeProof=true. The temp file is always deleted.
export const achievementUpdateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveAchievementDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const { id } = req.params as unknown as AchievementIdParamDto;
    const data = await updateAchievement({
      userId: req.userSession!.userId,
      id,
      fields: parsed.data,
      proof: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Achievement updated", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
