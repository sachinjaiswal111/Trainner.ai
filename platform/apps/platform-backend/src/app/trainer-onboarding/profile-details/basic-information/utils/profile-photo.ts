import type { ImageKind } from "@trainerr/file-upload";
import type { ProfilePhoto } from "@trainerr/types";
import { env } from "../../../../../config/env.config";
import { storage } from "../../../../../utils/storage/s3";

// Extension + Content-Type per REAL image kind (detected from the bytes).
export const PHOTO_KIND: Record<ImageKind, { ext: string; contentType: string }> = {
  jpeg: { ext: ".jpg", contentType: "image/jpeg" },
  png: { ext: ".png", contentType: "image/png" },
  webp: { ext: ".webp", contentType: "image/webp" },
};

// Fixed key per user + type: a new photo OVERWRITES the stored one.
export const avatarKeyFor = (userId: number, ext: string) => `avatars/${userId}${ext}`;

// users.avatar_url key -> short-lived signed link the browser DISPLAYS (<img src>).
export async function toProfilePhoto(key: string | null): Promise<ProfilePhoto | null> {
  if (!key) return null;
  const ttl = env.AVATAR_URL_TTL_SECONDS;
  return { url: await storage.getViewUrl(key, ttl), urlExpiresInSeconds: ttl };
}
