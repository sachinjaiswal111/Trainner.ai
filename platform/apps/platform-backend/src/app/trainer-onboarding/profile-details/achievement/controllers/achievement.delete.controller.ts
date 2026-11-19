import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { AchievementIdParamDto } from "../achievement.dto";
import { deleteAchievement } from "../services/achievement.delete.service";

export const achievementDeleteController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as AchievementIdParamDto;
  await deleteAchievement(req.userSession!.userId, id);
  new ApiSuccessResponse("Achievement removed", null).send(res);
});
