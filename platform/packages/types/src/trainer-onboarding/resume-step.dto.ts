import { z } from "zod";

// Onboarding step 2 (Your resume): a resume file and/or pasted resume text and/or
// a LinkedIn profile link. The first save creates the trainers row (step -> 3);
// later saves only update. All null = skipped.

export const RESUME_MAX_MB = 5;
export const RESUME_FILE_EXTENSIONS = [".pdf", ".doc", ".docx", ".txt"] as const;
export const RESUME_TEXT_MIN_LENGTH = 40;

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

// GET + PUT /trainer-onboarding/steps/resume
export interface ResumeStepData {
  resume: UploadedResume | null;
  resumeText: string | null;
  linkedinUrl: string | null;
}

export const saveResumeStepDto = z.object({
  resumeKey: z.string().min(1).nullable(), // from resume-upload
  resumeText: z.string().trim().min(RESUME_TEXT_MIN_LENGTH).nullable(),
  linkedinUrl: linkedinProfileUrlSchema.nullable(),
});
export type SaveResumeStepDto = z.infer<typeof saveResumeStepDto>;
