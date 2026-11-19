import { trainersRepository } from "@trainerr/dal";
import type { BasicInfo } from "@trainerr/types";
import { toProfilePhoto } from "../utils/profile-photo";

// What is saved (also the PUT answer): DB fields + city with its state + a fresh
// signed VIEW link for the photo. Nothing saved yet -> every field null.
export async function getBasicInformation(userId: number): Promise<BasicInfo> {
  const { avatarKey, ...info } = await trainersRepository.findBasicInfo(userId);
  return { ...info, photo: await toProfilePhoto(avatarKey) };
}
