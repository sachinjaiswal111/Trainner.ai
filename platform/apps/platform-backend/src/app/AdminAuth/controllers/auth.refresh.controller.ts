import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { refreshSession } from "../services/auth.refresh.service";
import { clearRefreshCookie, readRefreshCookie, setRefreshCookie } from "../utils/refresh-cookie";

export const refreshController = asyncHandler(async (req, res) => {
  try {
    const { session, refreshToken } = await refreshSession(readRefreshCookie(req));
    setRefreshCookie(res, refreshToken);
    new ApiSuccessResponse("Session refreshed", session).send(res);
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
});
