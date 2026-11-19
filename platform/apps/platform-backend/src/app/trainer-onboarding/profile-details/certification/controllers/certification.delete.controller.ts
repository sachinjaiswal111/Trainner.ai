import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { CertificationIdParamDto } from "../certification.dto";
import { deleteCertification } from "../services/certification.delete.service";

export const certificationDeleteController = asyncHandler(async (req, res) => {
  const { id } = req.params as unknown as CertificationIdParamDto;
  await deleteCertification(req.userSession!.userId, id);
  new ApiSuccessResponse("Certification removed", null).send(res);
});
