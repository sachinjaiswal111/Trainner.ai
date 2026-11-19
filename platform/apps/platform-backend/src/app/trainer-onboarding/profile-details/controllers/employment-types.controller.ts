import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listEmploymentTypes } from "../services/employment-types.service";

export const employmentTypesController = asyncHandler(async (_req, res) => {
  new ApiSuccessResponse("Employment types", await listEmploymentTypes()).send(res);
});
