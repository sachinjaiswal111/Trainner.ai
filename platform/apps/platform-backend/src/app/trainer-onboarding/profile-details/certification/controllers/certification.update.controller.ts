import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveCertificationDto, type CertificationIdParamDto } from "../certification.dto";
import { updateCertification } from "../services/certification.update.service";

// req.params is DTO-parsed. File: a new one replaces the saved file; none keeps it unless
// removeFile=true. The temp file is always deleted.
export const certificationUpdateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveCertificationDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const { id } = req.params as unknown as CertificationIdParamDto;
    const data = await updateCertification({
      userId: req.userSession!.userId,
      id,
      fields: parsed.data,
      file: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Certification updated", data).send(res);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
