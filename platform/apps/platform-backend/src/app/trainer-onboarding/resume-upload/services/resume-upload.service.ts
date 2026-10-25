import path from "node:path";
import {
  trainerProfileLinksRepository,
  trainerResumeLinksRepository,
  trainersRepository,
  usersRepository,
  withTransaction,
} from "@trainerr/dal";
import { PROFILE_LINK_TYPE } from "@trainerr/enums";
import { detectFileKind } from "@trainerr/file-upload";
import { BadRequestError, ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, type ResumeUploaded } from "@trainerr/types";
import { logger } from "../../../../logger";
import { storage } from "../../../../utils/storage/s3";
import { originalNameMetadata, RESUME_KIND, resumeKeyFor, toResumeFile } from "../utils/resume-file";

// Onboarding step after "Your resume" (step 2) - the review step (FE onboarding-steps.ts).
const STEP_AFTER_RESUME = 3;

export interface UploadResumeInput {
  userId: number;
  // The multer temp file. The CONTROLLER deletes it afterwards.
  file: { path: string; originalName: string; size: number };
  linkedinUrl: string | null;
}

// Trainer onboarding step 2. Order: check content -> S3 -> ONE DB transaction
// (trainer row created on first upload, resume link + LinkedIn link updated,
// step advanced). S3 goes first so the DB never points at a file that doesn't
// exist; if the DB step then fails, the NEW object is removed again.
// Also returns the trainer's resulting onboardingStep: it lives in the session
// token, so the controller re-issues the cookie with it.
export async function uploadResume({
  userId,
  file,
  linkedinUrl,
}: UploadResumeInput): Promise<{ uploaded: ResumeUploaded; onboardingStep: number }> {
  logger.info("uploadResume: start", { userId, bytes: file.size });

  // The extension was only the client's claim - the bytes must agree with it.
  const kind = await detectFileKind(file.path);
  if (!kind || RESUME_KIND[kind].ext !== path.extname(file.originalName).toLowerCase()) {
    throw new BadRequestError("This file is not a valid PDF, DOC or DOCX document", API_ERROR_CODE.VALIDATION_FAILED);
  }
  const { ext, contentType } = RESUME_KIND[kind];

  // Fixed key per user + type: a re-upload OVERWRITES the stored file (user decision).
  const key = resumeKeyFor(userId, ext);
  // Known BEFORE the upload: if the DB already points at this key, the upload
  // overwrites a referenced object, which must then never be deleted on failure.
  const keyAlreadyReferenced = (await trainersRepository.findSourceResumeKey(userId)) === key;
  try {
    // The original name rides along as metadata - GET reads it back from S3.
    await storage.upload({ filePath: file.path, key, contentType, metadata: originalNameMetadata(file.originalName) });
  } catch (err) {
    logger.error("uploadResume: storage upload failed", { userId, key, reason: err instanceof Error ? err.message : String(err) });
    throw new ServiceUnavailableError("We could not save your resume. Please try again.", API_ERROR_CODE.FILE_UPLOAD_FAILED);
  }

  let previousKey: string | null;
  let savedLinkedinUrl: string | null;
  let onboardingStep: number;
  try {
    ({ previousKey, savedLinkedinUrl, onboardingStep } = await withTransaction(async (tx) => {
      // Creates the trainers row on the first upload and locks it, so two
      // uploads by the same trainer can't interleave their link upserts.
      const trainer = await trainersRepository.ensureTrainerForUpdate(userId, tx);
      await trainersRepository.setSourceResumeKey(userId, key, tx);
      await trainerResumeLinksRepository.upsertCurrentResumeLink(userId, key, tx);

      const linkedinTypeId = await trainerProfileLinksRepository.findProfileLinkTypeIdByName(PROFILE_LINK_TYPE.LINKEDIN, tx);
      // A deployment mistake, not a user error - fails loudly (500) and rolls back.
      if (linkedinTypeId === undefined) throw new Error("enum_profile_link_type 'linkedin' is missing - run db:seed");
      if (linkedinUrl) await trainerProfileLinksRepository.upsertProfileLink(userId, linkedinTypeId, linkedinUrl, tx);
      const storedLinkedinUrl =
        linkedinUrl ?? (await trainerProfileLinksRepository.findProfileLinkUrl(userId, linkedinTypeId, tx)) ?? null;

      const step = await usersRepository.advanceOnboardingStep(userId, STEP_AFTER_RESUME, tx);
      return { previousKey: trainer.sourceResumeKey, savedLinkedinUrl: storedLinkedinUrl, onboardingStep: step };
    }));
  } catch (err) {
    // Same key as before = the object was overwritten in place and the DB still
    // points at it, so it must NOT be deleted. A brand-new key is an orphan.
    if (!keyAlreadyReferenced) {
      await storage.delete(key).catch(() => logger.error("uploadResume: failed to remove orphaned object", { userId, key }));
    }
    throw err;
  }

  // Type changed (e.g. .pdf -> .docx): the old object is no longer referenced.
  if (previousKey && previousKey !== key) {
    await storage
      .delete(previousKey)
      .catch(() => logger.error("uploadResume: failed to delete the previous resume object", { userId, key: previousKey }));
  }

  logger.info("uploadResume: done", { userId, key, onboardingStep });
  return {
    uploaded: {
      resume: await toResumeFile({ key, name: file.originalName, size: file.size, type: contentType }),
      linkedinUrl: savedLinkedinUrl,
    },
    onboardingStep,
  };
}
