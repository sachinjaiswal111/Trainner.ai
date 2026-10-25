import { z } from "zod";

// Onboarding step 2 (Your resume): a resume FILE (required) + an optional LinkedIn
// profile link, saved by ONE POST /trainer-onboarding/resume-upload (the first
// upload creates the trainers row; step -> 3). GET returns what was saved.

export const RESUME_MAX_MB = 5;
// PDF / Word only (user decision, 24 Oct) - the backend also checks the file CONTENT.
export const RESUME_FILE_EXTENSIONS = [".pdf", ".doc", ".docx"] as const;
export type ResumeFileExtension = (typeof RESUME_FILE_EXTENSIONS)[number];

export const linkedinProfileUrlSchema = z
  .string()
  .trim()
  .regex(/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_%-]+\/?$/i, "Use your profile link - it looks like linkedin.com/in/your-name");

// POST /trainer-onboarding/resume-upload (multipart `file`) - the stored file.
export interface UploadedResume {
  key: string; // object-storage key
  name: string;
  size: number; // bytes
  type: string; // MIME
}

// POST /trainer-onboarding/resume-upload - multipart: `file` (required) + these
// text fields. Validated AFTER multer parsed the body.
export const uploadResumeDto = z.object({
  // Optional; "" (empty form field) counts as not sent.
  linkedinUrl: z.preprocess((v) => (v === "" ? undefined : v), linkedinProfileUrlSchema.optional()),
});
export type UploadResumeDto = z.infer<typeof uploadResumeDto>;

// The stored resume. `downloadUrl` is a short-lived signed link that DOWNLOADS
// the file (Content-Disposition: attachment) when opened - request it again
// (GET) once it expired.
export interface ResumeFile extends UploadedResume {
  downloadUrl: string;
  downloadUrlExpiresInSeconds: number;
}

// Response of POST resume-upload.
export interface ResumeUploaded {
  resume: ResumeFile;
  // The trainer's saved LinkedIn profile (this request's, else the stored one), or null.
  linkedinUrl: string | null;
}

// Response of GET resume-upload: the same shape as the POST answer, so the FE
// can prefill the step. resume null = nothing uploaded yet (no trainers row).
export interface ResumeDetails {
  resume: ResumeFile | null;
  linkedinUrl: string | null;
}
