import path from "node:path";
import type { FileKind } from "@trainerr/file-upload";
import type { ResumeFile, ResumeFileExtension } from "@trainerr/types";
import { env } from "../../../../config/env.config";
import { storage } from "../../../../utils/storage/s3";

// Extension + Content-Type per REAL file kind (detected from the bytes).
export const RESUME_KIND: Record<FileKind, { ext: ResumeFileExtension; contentType: string }> = {
  pdf: { ext: ".pdf", contentType: "application/pdf" },
  docx: { ext: ".docx", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  doc: { ext: ".doc", contentType: "application/msword" },
};

// The DB stores only the S3 key, so the client's original file name travels as
// S3 object metadata (x-amz-meta-original-name). S3 metadata must be US-ASCII,
// hence URI-encoded.
const ORIGINAL_NAME_META = "original-name";

export const resumeKeyFor = (userId: number, ext: ResumeFileExtension) => `resumes/${userId}_resume${ext}`;

export const originalNameMetadata = (name: string): Record<string, string> => ({ [ORIGINAL_NAME_META]: encodeURIComponent(name) });

// Original name from the object's metadata; falls back to "resume.<ext>" for an
// object stored without it (or with a value that doesn't decode).
export function originalNameFrom(key: string, metadata: Record<string, string>): string {
  const encoded = metadata[ORIGINAL_NAME_META];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      // fall through
    }
  }
  return `resume${path.extname(key)}`;
}

// The ResumeFile both POST and GET answer, with a fresh signed download link.
export async function toResumeFile(file: { key: string; name: string; size: number; type: string }): Promise<ResumeFile> {
  const ttl = env.RESUME_DOWNLOAD_URL_TTL_SECONDS;
  return { ...file, downloadUrl: await storage.getDownloadUrl(file.key, file.name, ttl), downloadUrlExpiresInSeconds: ttl };
}
