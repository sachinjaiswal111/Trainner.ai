import type { NextFunction, Request, RequestHandler, Response } from "express";
import { createFileUploader, FileUploadError } from "@trainerr/file-upload";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE, RESUME_FILE_EXTENSIONS, RESUME_MAX_MB } from "@trainerr/types";
import { UPLOAD_TEMP_DIR } from "./temp-dir";

// Package errors -> the app's 400 VALIDATION_FAILED (the package knows nothing about HTTP codes).
function toHttpErrors(upload: RequestHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) =>
    upload(req, res, (err?: unknown) => {
      if (err instanceof FileUploadError) return next(new BadRequestError(err.message, API_ERROR_CODE.VALIDATION_FAILED));
      next(err as Error | undefined);
    });
}

// Resume upload: multipart field `file`, PDF/DOC/DOCX, <= RESUME_MAX_MB. Must
// run AFTER authenticateUser - the temp name is "<userId>_<original name>", so
// the same user uploading the same file name again overwrites it (user decision).
export const resumeUploader: RequestHandler = toHttpErrors(
  createFileUploader({
    tempDir: UPLOAD_TEMP_DIR,
    fieldName: "file",
    maxBytes: RESUME_MAX_MB * 1024 * 1024,
    allowedExtensions: RESUME_FILE_EXTENSIONS,
    fileName: (req, safeOriginalName) => `${req.userSession!.userId}_${safeOriginalName}`,
  }),
);
