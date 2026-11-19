import { trainersRepository, usersRepository, withTransaction } from "@trainerr/dal";
import type { ImageKind } from "@trainerr/file-upload";
import { ServiceUnavailableError } from "@trainerr/http";
import { API_ERROR_CODE, type BasicInfo, type SaveBasicInfoDto } from "@trainerr/types";
import { logger } from "../../../../../logger";
import { storage } from "../../../../../utils/storage/s3";
import { assertCityChoice, resolveCityId } from "../../utils/city";
import { avatarKeyFor, PHOTO_KIND } from "../utils/profile-photo";
import { getBasicInformation } from "./basic-information.get.service";

export interface SaveBasicInformationInput {
  userId: number;
  fields: SaveBasicInfoDto;
  // The verified temp image (null = keep the stored photo). The CONTROLLER deletes it afterwards.
  photo: { path: string; kind: ImageKind } | null;
}

// Profile details - Basic information (UPSERT, full replace of the text fields).
// Order: city check (read-only) -> photo to S3 -> ONE DB transaction (trainers row
// ensured + locked, pending city created if added, fields + avatar key saved). S3 goes
// first so the DB never points at a missing file; if the DB step fails, a NEW object is
// removed again. Does not move the onboarding step.
export async function saveBasicInformation({ userId, fields, photo }: SaveBasicInformationInput): Promise<BasicInfo> {
  logger.info("saveBasicInformation: start", { userId, withPhoto: !!photo, addsCity: fields.cityId === undefined });

  // A bad city must fail BEFORE anything is uploaded.
  await assertCityChoice(fields, userId);

  let key: string | null = null;
  let previousKey: string | null = null;
  if (photo) {
    const { ext, contentType } = PHOTO_KIND[photo.kind];
    key = avatarKeyFor(userId, ext);
    previousKey = await usersRepository.findAvatarKey(userId);
    try {
      await storage.upload({ filePath: photo.path, key, contentType });
    } catch (err) {
      logger.error("saveBasicInformation: storage upload failed", { userId, key, reason: err instanceof Error ? err.message : String(err) });
      throw new ServiceUnavailableError("We could not save your photo. Please try again.", API_ERROR_CODE.FILE_UPLOAD_FAILED);
    }
  }

  try {
    await withTransaction(async (tx) => {
      // Creates the trainers row if missing and locks it: two saves can't interleave.
      await trainersRepository.ensureTrainerForUpdate(userId, tx);
      const cityId = await resolveCityId(fields, userId, tx);
      await trainersRepository.updateBasicInfo(
        userId,
        {
          firstName: fields.firstName,
          middleName: fields.middleName,
          lastName: fields.lastName,
          headline: fields.headline,
          about: fields.about,
          cityId,
        },
        tx,
      );
      if (key) await usersRepository.setAvatarKey(userId, key, tx);
    });
  } catch (err) {
    // Same key as before = overwritten in place and still referenced: keep it.
    if (key && previousKey !== key) {
      await storage.delete(key).catch(() => logger.error("saveBasicInformation: failed to remove orphaned photo", { userId, key }));
    }
    throw err;
  }

  // Type changed (e.g. .png -> .jpg): the old object is no longer referenced.
  if (key && previousKey && previousKey !== key) {
    await storage
      .delete(previousKey)
      .catch(() => logger.error("saveBasicInformation: failed to delete the previous photo", { userId, key: previousKey }));
  }

  logger.info("saveBasicInformation: done", { userId, photoKey: key });
  return getBasicInformation(userId);
}
