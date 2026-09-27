import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  APP_ENV: z.enum(["development", "production"]),
  PORT: z.coerce.number().default(4002),
  DATABASE_URL: z.string().trim().min(1),
  API_BASE_URL: z.string().trim().url(),
  SERVICE_COMMUNICATION_SECRET: z.string().trim().min(1),

  // In Lambda, credentials come from the function's IAM role and the region is
  // injected by the runtime - so these are only required for the local loop.
  AWS_REGION: z.string().trim().default("us-east-1"),
  AWS_ACCESS_KEY_ID: z.string().trim().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().trim().optional(),
  AWS_ENDPOINT_URL_OVERRIDE: z.string().trim().optional(), // LocalStack only
  SQS_QUEUE_URL: z.string().trim().min(1),

  OTEL_SERVICE_NAME: z.string().trim().min(1),
  OTEL_SERVICE_NAMESPACE: z.string().trim().optional(),
  OTEL_DEPLOYMENT_ENVIRONMENT: z.string().trim().optional(),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().trim().optional(),
  OTEL_EXPORTER_OTLP_HEADERS: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment variables: ${parsed.error.message}`);
}
export const env = parsed.data;
