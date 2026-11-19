import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listAchievements } from "../services/achievement.list.service";

export const achievementListController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Achievements", await listAchievements(req.userSession!.userId)).send(res);
});
