import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { clearRefreshCookie } from "../utils/refresh-cookie";

// Ends THIS browser's session. Other sessions end when their refresh token
// expires or users.token_version is bumped.
export const logoutController = asyncHandler(async (_req, res) => {
  clearRefreshCookie(res);
  new ApiSuccessResponse("Logged out", null).send(res);
});
