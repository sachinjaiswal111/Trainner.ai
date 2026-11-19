import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { SaveTrainingStatsDto } from "../training-experience.dto";
import { saveTrainingStats } from "../services/training-stats.save.service";

// req.body is DTO-parsed (validate(saveTrainingStatsDto) ran first).
export const trainingStatsSaveController = asyncHandler(async (req, res) => {
  const data = await saveTrainingStats(req.userSession!.userId, req.body as SaveTrainingStatsDto);
  new ApiSuccessResponse("Training totals saved", data).send(res);
});
