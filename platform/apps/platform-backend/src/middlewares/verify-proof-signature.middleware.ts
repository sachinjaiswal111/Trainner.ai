import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { detectFileKind, detectImageKind, removeTempFile } from "@trainerr/file-upload";
import { BadRequestError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// A proof file's real type (from its bytes): an image or a document.
export type ProofKind = "jpeg" | "png" | "pdf" | "doc" | "docx";

// Extensions each real type may carry - the content must AGREE with the name.
const EXTENSIONS: Record<ProofKind, readonly string[]> = {
  jpeg: [".jpg", ".jpeg"],
  png: [".png"],
  pdf: [".pdf"],
  doc: [".doc"],
  docx: [".docx"],
};

async function detectProofKind(filePath: string): Promise<ProofKind | null> {
  const image = await detectImageKind(filePath);
  if (image === "jpeg" || image === "png") return image;
  if (image) return null; // webp is not an accepted proof type
  return detectFileKind(filePath);
}

// Mount right AFTER a proof uploader (multer). The name is only the client's claim: read
// the temp file's first bytes ("magic bytes") and accept only a real JPG / PNG / PDF / DOC /
// DOCX whose content matches its extension (an .exe renamed to .pdf, or a PNG called .pdf,
// is rejected). Rejected files are deleted here and answered 400 - they never reach S3 or
// the database. Sets req.proofKind. No file (optional upload) = nothing to check.
export async function verifyProofSignature(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const file = req.file;
  if (!file) return next();
  try {
    const kind = await detectProofKind(file.path);
    if (!kind || !EXTENSIONS[kind].includes(path.extname(file.originalname).toLowerCase())) {
      await removeTempFile(file.path);
      return next(new BadRequestError("This file is not a valid JPG, PNG, PDF, DOC or DOCX file", API_ERROR_CODE.VALIDATION_FAILED));
    }
    req.proofKind = kind;
    next();
  } catch (err) {
    await removeTempFile(file.path);
    next(err);
  }
}
