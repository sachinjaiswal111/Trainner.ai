import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listStates } from "../services/states.service";

export const statesController = asyncHandler(async (_req, res) => {
  new ApiSuccessResponse("States", await listStates()).send(res);
});
