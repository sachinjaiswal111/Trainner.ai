import type { NextFunction, Request, Response } from "express";
import { detectImageKind, removeTempFile } from "@trainerr/file-upload";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// Mount right AFTER an image uploader (multer). The file name/extension is only the
// client's claim: read the first bytes ("magic bytes") of the temp file and accept
// only a real JPEG / PNG / WebP. Anything else (e.g. an .exe renamed to .jpg) is
// deleted here and answered 400 - it never reaches S3 or the database. The file is
// only read, never executed. No file (optional upload) = nothing to check.
export async function verifyImageSignature(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const file = req.file;
  if (!file) return next();
  try {
    const kind = await detectImageKind(file.path);
    if (!kind) {
      await removeTempFile(file.path);
      return next(new BadRequestError("This file is not a valid JPG, PNG or WebP image", API_ERROR_CODE.VALIDATION_FAILED));
    }
    req.imageKind = kind;
    next();
  } catch (err) {
    await removeTempFile(file.path);
    next(err);
  }
}
