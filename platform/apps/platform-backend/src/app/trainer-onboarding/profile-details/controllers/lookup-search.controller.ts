import type { SearchableLookup } from "@trainerr/dal";
import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { LookupSearchQueryDto } from "../profile-details.dto";
import { searchLookup } from "../services/lookup-search.service";

// One controller per searchable list (institutions, companies, fields of study, specializations).
// req.query is DTO-parsed (validate(lookupSearchQueryDto, "query") ran first).
export const lookupSearchController = (kind: SearchableLookup) =>
  asyncHandler(async (req, res) => {
    const { q } = req.query as unknown as LookupSearchQueryDto;
    new ApiSuccessResponse("Matches", await searchLookup(kind, req.userSession!.userId, q)).send(res);
  });
