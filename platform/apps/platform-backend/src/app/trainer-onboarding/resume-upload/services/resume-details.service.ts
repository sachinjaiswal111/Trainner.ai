import { trainerProfileLinksRepository, trainersRepository } from "@trainerr/dal";
import { PROFILE_LINK_TYPE } from "@trainerr/enums";
import { ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, type ResumeDetails } from "@trainerr/types";
import { logger } from "../../../../logger";
import { storage } from "../../../../utils/storage/s3";
import { originalNameFrom, toResumeFile } from "../utils/resume-file";

// What POST resume-upload saved, in the SAME shape (for the FE to prefill the
// step): DB -> S3 key + LinkedIn; S3 metadata -> name / size / type; plus a
// fresh signed download link. No trainers row = nothing uploaded yet -> nulls.
export async function getResumeDetails(userId: number): Promise<ResumeDetails> {
  const key = await trainersRepository.findSourceResumeKey(userId);
  if (!key) return { resume: null, linkedinUrl: null };

  const linkedinTypeId = await trainerProfileLinksRepository.findProfileLinkTypeIdByName(PROFILE_LINK_TYPE.LINKEDIN);
  const linkedinUrl =
    (linkedinTypeId !== undefined && (await trainerProfileLinksRepository.findProfileLinkUrl(userId, linkedinTypeId))) || null;

  let info: Awaited<ReturnType<typeof storage.getObjectInfo>>;
  try {
    info = await storage.getObjectInfo(key);
  } catch (err) {
    logger.error("getResumeDetails: storage lookup failed", { userId, key, reason: err instanceof Error ? err.message : String(err) });
    throw new ServiceUnavailableError("We could not load your resume. Please try again.", API_ERROR_CODE.FILE_UPLOAD_FAILED);
  }
  if (!info) {
    // DB points at a missing object (e.g. LocalStack restarted - it keeps no data).
    // Report "no resume" so the trainer can upload again instead of a broken link.
    logger.warn("getResumeDetails: stored resume object is missing", { userId, key });
    return { resume: null, linkedinUrl };
  }

  return {
    resume: await toResumeFile({
      key,
      name: originalNameFrom(key, info.metadata),
      size: info.bytes,
      type: info.contentType ?? "application/octet-stream",
    }),
    linkedinUrl,
  };
}
