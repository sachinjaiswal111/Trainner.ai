import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listDegreeTypes } from "../services/degree-types.service";

export const degreeTypesController = asyncHandler(async (_req, res) => {
  new ApiSuccessResponse("Degree types", await listDegreeTypes()).send(res);
});
