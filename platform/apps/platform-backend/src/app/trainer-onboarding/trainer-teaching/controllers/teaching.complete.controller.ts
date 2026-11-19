import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { CompleteTeachingResult } from "@trainerr/types";
import { setUserSessionCookie } from "../../../user-auth/utils/user-session";
import { completeTeaching } from "../services/teaching.complete.service";

// No body - the trainer is the session user. The step lives in the session token: re-issue the cookie
// with the new one, so GET /user/auth/me (and the FE guards) see step 5.
export const teachingCompleteController = asyncHandler(async (req, res) => {
  const session = req.userSession!;
  const onboardingStep = await completeTeaching(session.userId);
  if (onboardingStep !== session.onboardingStep) setUserSessionCookie(res, { ...session, onboardingStep });
  const data: CompleteTeachingResult = { onboardingStep };
  new ApiSuccessResponse("Teaching completed", data).send(res);
});
