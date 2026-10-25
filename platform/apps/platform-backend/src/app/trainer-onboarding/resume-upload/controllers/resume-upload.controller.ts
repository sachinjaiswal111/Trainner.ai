import { removeTempFile } from "@trainerr/file-upload";
import { ApiSuccessResponse, asyncHandler, ValidationError } from "@trainerr/http";
import { uploadResumeDto } from "../resume-upload.dto";
import { setUserSessionCookie } from "../../../user-auth/utils/user-session";
import { uploadResume } from "../services/resume-upload.service";

// req.file = the multer temp file (resumeUploader guarantees it exists).
// Whatever happens - bad linkedinUrl, wrong content, S3 or DB failure - the
// temp file is deleted before the response.
export const resumeUploadController = asyncHandler(async (req, res) => {
  const file = req.file!;
  try {
    const parsed = uploadResumeDto.safeParse(req.body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);

    const session = req.userSession!;
    const { uploaded, onboardingStep } = await uploadResume({
      userId: session.userId,
      file: { path: file.path, originalName: file.originalname, size: file.size },
      linkedinUrl: parsed.data.linkedinUrl ?? null,
    });
    // The step lives in the session token: re-issue the cookie with the new one,
    // so GET /user/auth/me routes the trainer to the next step.
    if (onboardingStep !== session.onboardingStep) setUserSessionCookie(res, { ...session, onboardingStep });
    new ApiSuccessResponse("Resume uploaded", uploaded).send(res, 201);
  } finally {
    await removeTempFile(file.path);
  }
});
