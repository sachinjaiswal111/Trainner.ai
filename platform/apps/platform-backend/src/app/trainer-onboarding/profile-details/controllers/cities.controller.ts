import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { StateIdParamDto } from "../profile-details.dto";
import { listCities } from "../services/cities.service";

// req.params is the DTO-PARSED params (validate(stateIdParamDto, "params") ran first).
export const citiesController = asyncHandler(async (req, res) => {
  const { stateId } = req.params as unknown as StateIdParamDto;
  new ApiSuccessResponse("Cities", await listCities(stateId, req.userSession!.userId)).send(res);
});
