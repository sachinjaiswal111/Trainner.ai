import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { CompleteProfileDetailsResult } from "@trainerr/types";
import { setUserSessionCookie } from "../../../user-auth/utils/user-session";
import { completeProfileDetails } from "../services/profile-details-complete.service";

// No body - the trainer is the session user. The step lives in the session token: re-issue the
// cookie with the new one, so GET /user/auth/me (and the FE guards) see step 4.
export const profileDetailsCompleteController = asyncHandler(async (req, res) => {
  const session = req.userSession!;
  const onboardingStep = await completeProfileDetails(session.userId);
  if (onboardingStep !== session.onboardingStep) setUserSessionCookie(res, { ...session, onboardingStep });
  const data: CompleteProfileDetailsResult = { onboardingStep };
  new ApiSuccessResponse("Profile details completed", data).send(res);
});
