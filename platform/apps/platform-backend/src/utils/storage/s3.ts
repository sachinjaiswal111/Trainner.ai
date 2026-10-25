import { createS3Storage, type FileStorage } from "@trainerr/s3";
import { env } from "../../config/env.config";
import { logger } from "../../logger";

// App-wide singleton. Feature code imports this, never the package factory.
// AWS_ENDPOINT_URL_OVERRIDE set = LocalStack (dev); unset = real S3.
export const storage: FileStorage = createS3Storage(
  {
    bucket: env.S3_BUCKET,
    region: env.S3_REGION ?? env.AWS_REGION,
    endpoint: env.AWS_ENDPOINT_URL_OVERRIDE || undefined,
    credentials: { accessKeyId: env.AWS_ACCESS_KEY_ID, secretAccessKey: env.AWS_SECRET_ACCESS_KEY },
  },
  logger,
);
