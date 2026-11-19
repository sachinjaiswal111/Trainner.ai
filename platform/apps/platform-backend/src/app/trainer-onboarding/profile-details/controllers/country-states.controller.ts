import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { CountryIdParamDto } from "../profile-details.dto";
import { listCountryStates } from "../services/countries.service";

// req.params is the DTO-PARSED params (validate(countryIdParamDto, "params") ran first).
export const countryStatesController = asyncHandler(async (req, res) => {
  const { countryId } = req.params as unknown as CountryIdParamDto;
  new ApiSuccessResponse("States", await listCountryStates(countryId)).send(res);
});
