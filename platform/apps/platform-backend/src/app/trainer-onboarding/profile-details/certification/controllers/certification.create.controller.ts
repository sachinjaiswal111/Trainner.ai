import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { saveCertificationDto } from "../certification.dto";
import { createCertification } from "../services/certification.create.service";

// req.file = the OPTIONAL multer temp certificate file (verifyProofSignature already proved its
// content and set req.proofKind). Whatever happens, the temp file is deleted before the response.
export const certificationCreateController = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveCertificationDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const data = await createCertification({
      userId: req.userSession!.userId,
      fields: parsed.data,
      file: file && req.proofKind ? { path: file.path, originalName: file.originalname, kind: req.proofKind } : null,
    });
    new ApiSuccessResponse("Certification added", data).send(res, 201);
  } finally {
    if (file) await removeTempFile(file.path);
  }
});
