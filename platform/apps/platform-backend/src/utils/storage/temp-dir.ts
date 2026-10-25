import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { env } from "../../config/env.config";
import { logger } from "../../logger";

// Absolute, so multer and cleanup agree regardless of later cwd changes.
export const UPLOAD_TEMP_DIR = path.resolve(env.UPLOAD_TEMP_DIR);

// Called once at startup, before the server listens. Creates the folder and
// deletes leftovers: every request removes its own temp file, so anything still
// here was orphaned by a crash/kill mid-request.
export async function prepareUploadTempDir(): Promise<void> {
  await mkdir(UPLOAD_TEMP_DIR, { recursive: true });
  const leftovers = await readdir(UPLOAD_TEMP_DIR);
  await Promise.all(leftovers.map((name) => rm(path.join(UPLOAD_TEMP_DIR, name), { force: true, recursive: true })));
  if (leftovers.length > 0) logger.warn("upload temp dir: removed leftover files", { count: leftovers.length });
}
