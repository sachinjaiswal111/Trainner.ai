import { randomUUID } from "node:crypto";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { createFileUploader, FileUploadError } from "@trainerr/file-upload";
import { BadRequestError } from "@trainerr/http";
import {
  API_ERROR_CODE,
  PROFILE_PHOTO_FILE_EXTENSIONS,
  PROFILE_PHOTO_UPLOAD_MAX_MB,
  RESUME_FILE_EXTENSIONS,
  RESUME_MAX_MB,
  PROOF_FILE_EXTENSIONS,
  PROOF_MAX_MB,
} from "@trainerr/types";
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

// Profile photo: OPTIONAL multipart field `photo` (the FE sends a cropped JPEG of
// ~100 KB; PNG/WebP also accepted), <= PROFILE_PHOTO_UPLOAD_MAX_MB. Run
// verifyImageSignature after it - the extension is only the client's claim.
export const profilePhotoUploader: RequestHandler = toHttpErrors(
  createFileUploader({
    tempDir: UPLOAD_TEMP_DIR,
    fieldName: "photo",
    maxBytes: PROFILE_PHOTO_UPLOAD_MAX_MB * 1024 * 1024,
    allowedExtensions: PROFILE_PHOTO_FILE_EXTENSIONS,
    required: false,
    fileName: (req, safeOriginalName) => `${req.userSession!.userId}_photo_${safeOriginalName}`,
  }),
);

// Proof file (work + training experience, education certificate): multipart field `proof` (JPG/PNG/PDF/DOC/DOCX), <= PROOF_MAX_MB.
// Optional at this layer (PUT keeps the stored proof without one); POST requires it in the
// controller. Run verifyProofSignature after it. The temp name is UNIQUE per upload: the
// controller deletes its temp file after the response, so a shared name (two entries with the
// same "salary.pdf" sent back to back) let one request's cleanup delete the next one's upload.
export const proofUploader: RequestHandler = toHttpErrors(
  createFileUploader({
    tempDir: UPLOAD_TEMP_DIR,
    fieldName: "proof",
    maxBytes: PROOF_MAX_MB * 1024 * 1024,
    allowedExtensions: PROOF_FILE_EXTENSIONS,
    required: false,
    // The list forms send up to ~11 text fields (work experience incl. skills); 20 leaves room.
    maxFields: 20,
    fileName: (req, safeOriginalName) => `${req.userSession!.userId}_proof_${randomUUID()}_${safeOriginalName}`,
  }),
);
