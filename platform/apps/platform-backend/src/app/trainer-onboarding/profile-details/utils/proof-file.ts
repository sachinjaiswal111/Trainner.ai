import { randomUUID } from "node:crypto";
import path from "node:path";
import { sanitizeFileName } from "@trainerr/file-upload";
import { ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, type ProofFile } from "@trainerr/types";
import { env } from "../../../../config/env.config";
import { logger } from "../../../../logger";
import type { ProofKind } from "../../../../middlewares/verify-proof-signature.middleware";
import { storage } from "../../../../utils/storage/s3";

// Content-Type per REAL proof kind (detected from the bytes by verifyProofSignature).
const CONTENT_TYPE: Record<ProofKind, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  ".jpg": CONTENT_TYPE.jpeg,
  ".jpeg": CONTENT_TYPE.jpeg,
  ".png": CONTENT_TYPE.png,
  ".pdf": CONTENT_TYPE.pdf,
  ".doc": CONTENT_TYPE.doc,
  ".docx": CONTENT_TYPE.docx,
};

// One S3 folder per section that stores proofs.
export type ProofFolder = "work-proofs" | "training-proofs" | "education-proofs" | "certification-files" | "achievement-proofs";

// <folder>/<userId>/<random>/<sanitized original name>: a NEW key per upload (the random
// part), so a replaced proof never overwrites a file another save may still point at, and the
// file name is read back from the key itself (no S3 call per list item).
export const proofKeyFor = (folder: ProofFolder, userId: number, originalName: string) =>
  `${folder}/${userId}/${randomUUID()}/${sanitizeFileName(originalName)}`;

// The verified temp file -> S3 under a fresh key. 503 FILE_UPLOAD_FAILED when storage fails.
export async function uploadProof(
  folder: ProofFolder,
  userId: number,
  proof: { path: string; originalName: string; kind: ProofKind },
): Promise<string> {
  const key = proofKeyFor(folder, userId, proof.originalName);
  try {
    await storage.upload({ filePath: proof.path, key, contentType: CONTENT_TYPE[proof.kind] });
  } catch (err) {
    logger.error("uploadProof: storage upload failed", { userId, key, reason: err instanceof Error ? err.message : String(err) });
    throw new ServiceUnavailableError("We could not save your proof file. Please try again.", API_ERROR_CODE.FILE_UPLOAD_FAILED);
  }
  return key;
}

// Never throws: a failed cleanup must not hide the request's real outcome (it's logged).
export async function deleteProofQuietly(key: string, reason: string): Promise<void> {
  await storage.delete(key).catch(() => logger.error(`deleteProof: failed to delete (${reason})`, { key }));
}

// The stored key -> name + type + a fresh signed DOWNLOAD link (signed locally, no S3 call).
export async function toProofFile(key: string): Promise<ProofFile> {
  const name = path.basename(key);
  const ttl = env.PROOF_DOWNLOAD_URL_TTL_SECONDS;
  return {
    name,
    type: CONTENT_TYPE_BY_EXT[path.extname(name).toLowerCase()] ?? "application/octet-stream",
    downloadUrl: await storage.getDownloadUrl(key, name, ttl),
    downloadUrlExpiresInSeconds: ttl,
  };
}
