import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { clearRefreshCookie } from "../utils/refresh-cookie";

// Ends THIS browser's session. Other sessions end when their refresh token
// expires or the password is reset (token_version bump).
export const logoutController = asyncHandler(async (_req, res) => {
  clearRefreshCookie(res);
  new ApiSuccessResponse("Logged out", null).send(res);
});
