import { open, rm } from "node:fs/promises";
import path from "node:path";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import multer from "multer";

// Multipart upload to a LOCAL TEMP FOLDER (multer disk storage). Every multer
// setting lives here; an app only passes the values (folder, field, limits,
// file naming). Knows nothing about S3, resumes or users - the caller moves
// the file to storage and ALWAYS deletes the temp file afterwards.

export interface FileUploaderOptions {
  // Must exist (the app creates it at startup).
  tempDir: string;
  // Multipart field that carries the file.
  fieldName: string;
  maxBytes: number;
  // Lowercase, with the dot (".pdf"). Checked on the client's file name only -
  // also check the CONTENT with detectFileKind() / detectImageKind() after the upload.
  allowedExtensions: readonly string[];
  // false = the file is optional (req.file stays undefined); default true -> MISSING_FILE.
  required?: boolean;
  // Max text fields next to the file (default 10). Forms with more fields (e.g. work experience)
  // raise it; anything beyond is rejected as INVALID_REQUEST.
  maxFields?: number;
  // Temp file name from the request + the SANITIZED original name. Same name
  // twice = multer overwrites the earlier temp file.
  fileName: (req: Request, safeOriginalName: string) => string;
}

export type FileUploadErrorReason = "MISSING_FILE" | "FILE_TOO_LARGE" | "INVALID_FILE_TYPE" | "INVALID_REQUEST";

// A client mistake (400 in the app). The message is safe to show the user.
export class FileUploadError extends Error {
  constructor(
    message: string,
    public readonly reason: FileUploadErrorReason,
  ) {
    super(message);
    this.name = "FileUploadError";
  }
}

const MAX_SAFE_NAME_LENGTH = 100;
const DEFAULT_MAX_FIELDS = 10;

// Client file names are untrusted: keep only the base name (drops "../" and
// "C:\..." paths), replace anything but letters, digits, ".", "_" and "-", and
// cap the length while keeping the extension.
export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "") || "file";
  if (cleaned.length <= MAX_SAFE_NAME_LENGTH) return cleaned;
  const ext = path.extname(cleaned).slice(0, 10);
  return cleaned.slice(0, MAX_SAFE_NAME_LENGTH - ext.length) + ext;
}

// Express middleware: saves at most ONE file (`fieldName`) into `tempDir` and
// sets req.file; text fields land in req.body. Every client-side problem
// (no file unless `required: false`, too big, wrong extension, malformed multipart) reaches next() as a
// FileUploadError. multer itself deletes a partially written file on error.
export function createFileUploader(options: FileUploaderOptions): RequestHandler {
  const allowed = options.allowedExtensions.map((ext) => ext.toLowerCase());
  const maxFields = options.maxFields ?? DEFAULT_MAX_FIELDS;

  const upload = multer({
    storage: multer.diskStorage({
      destination: options.tempDir,
      filename: (req, file, cb) => cb(null, options.fileName(req, sanitizeFileName(file.originalname))),
    }),
    // busboy's default is latin1, which garbles non-ASCII file names.
    defParamCharset: "utf8",
    limits: {
      fileSize: options.maxBytes,
      files: 1,
      // Only a few small text fields (e.g. a URL) are expected next to the file.
      fields: maxFields,
      fieldSize: 2 * 1024,
      parts: maxFields + 2,
    },
    fileFilter: (_req, file, cb) => {
      if (allowed.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true);
      cb(new FileUploadError(`Only ${allowed.join(", ")} files are allowed`, "INVALID_FILE_TYPE"));
    },
  }).single(options.fieldName);

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, (err: unknown) => {
      if (err instanceof FileUploadError) return next(err);
      if (err instanceof multer.MulterError) {
        return next(
          err.code === "LIMIT_FILE_SIZE"
            ? new FileUploadError(`The file is larger than ${Math.floor(options.maxBytes / (1024 * 1024))} MB`, "FILE_TOO_LARGE")
            : new FileUploadError(`Invalid upload: ${err.message}`, "INVALID_REQUEST"),
        );
      }
      if (err) {
        // busboy parse errors (not multipart, truncated body...) are client errors too.
        return next(new FileUploadError("Invalid upload request", "INVALID_REQUEST"));
      }
      if (!req.file && options.required !== false) return next(new FileUploadError(`Attach a file in the "${options.fieldName}" field`, "MISSING_FILE"));
      next();
    });
  };
}

// First `length` bytes of a file (fewer if the file is shorter).
async function readHead(filePath: string, length: number): Promise<Buffer> {
  const handle = await open(filePath, "r");
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export type FileKind = "pdf" | "docx" | "doc";

// Real type from the first bytes ("magic numbers"), so a renamed .exe is not
// accepted as a .pdf. DOCX is a ZIP container (any ZIP passes this check).
export async function detectFileKind(filePath: string): Promise<FileKind | null> {
  const head = await readHead(filePath, 8);
  if (head.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (head.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return "docx";
  if (head.equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return "doc";
  return null;
}

export type ImageKind = "jpeg" | "png" | "webp";

// Same idea for images - kept apart from detectFileKind so a document upload
// can never accept an image (and vice versa).
export async function detectImageKind(filePath: string): Promise<ImageKind | null> {
  const head = await readHead(filePath, 12);
  if (head.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpeg";
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  // RIFF container: "RIFF" <4-byte size> "WEBP".
  if (head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return null;
}

// Never throws: an already-missing file is fine, and a failed cleanup must not
// hide the request's real outcome (the startup sweep catches leftovers).
export async function removeTempFile(filePath: string): Promise<void> {
  await rm(filePath, { force: true }).catch(() => undefined);
}
