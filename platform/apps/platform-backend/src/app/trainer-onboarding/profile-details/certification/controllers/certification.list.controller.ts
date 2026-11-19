import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import { listCertifications } from "../services/certification.list.service";

export const certificationListController = asyncHandler(async (req, res) => {
  new ApiSuccessResponse("Certifications", await listCertifications(req.userSession!.userId)).send(res);
});
