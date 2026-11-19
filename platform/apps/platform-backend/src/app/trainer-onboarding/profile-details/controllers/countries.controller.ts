import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listCountries } from "../services/countries.service";

export const countriesController = asyncHandler(async (_req, res) => {
  new ApiSuccessResponse("Countries", await listCountries()).send(res);
});
