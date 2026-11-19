import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getTrainingStats } from "../services/training-stats.get.service";

export const trainingStatsGetController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Training totals", await getTrainingStats(req.userSession!.userId)).send(res);
});
