import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { getResumeDetails } from "../services/resume-details.service";

export const resumeDetailsController = asyncHandler(async (req, res) => {
  const data = await getResumeDetails(req.userSession!.userId);
  new ApiSuccessResponse(data.resume ? "Resume details" : "No resume uploaded yet", data).send(res);
});
