import "dotenv/config";
import { z } from "zod";

// PEM keys live on one .env line with literal "\n" escapes.
const pemKey = z.string().trim().min(1).transform((v) => v.replace(/\\n/g, "\n"));

const envSchema = z
  .object({
  // ONE .env per app for every environment - APP_ENV is the identifier.
  APP_ENV: z.enum(["development", "production"]),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().trim().min(1),
  CORS_ORIGINS: z.string().trim().default("http://localhost:5173"),

  JWT_ACCESS_PRIVATE_KEY: pemKey,
  JWT_ACCESS_PUBLIC_KEY: pemKey,
  JWT_REFRESH_SECRET: z.string().trim().min(32),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().default(15 * 60),
  REFRESH_TOKEN_TTL_SECONDS: z.coerce.number().default(7 * 24 * 60 * 60),

  WHATSAPP_DRIVER: z.enum(["console", "wati"]).default("console"),
  // Required when WHATSAPP_DRIVER=wati (checked below).
  WATI_API_ENDPOINT: z.string().trim().url().optional(),
  WATI_ACCESS_TOKEN: z.string().trim().min(1).optional(),
  WATI_OTP_TEMPLATE_NAME: z.string().trim().min(1).optional(),
  WATI_OTP_TEMPLATE_PARAM_NAME: z.string().trim().min(1).optional(),
  WATI_BROADCAST_NAME: z.string().trim().min(1).default("trainerr_otp"),
  OTP_HASH_SECRET: z.string().trim().min(32),
  OTP_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().nonnegative().default(60),

  // Signs the short-lived "WhatsApp verified" proof of trainer onboarding
  // step 1. Separate from every admin JWT secret.
  TRAINER_VERIFICATION_SECRET: z.string().trim().min(32),
  TRAINER_VERIFICATION_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(30 * 60),

  SERVICE_COMMUNICATION_SECRET: z.string().trim().min(1),

  AWS_REGION: z.string().trim().min(1),
  AWS_ACCESS_KEY_ID: z.string().trim().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().trim().min(1),
  AWS_ENDPOINT_URL_OVERRIDE: z.string().trim().optional(), // LocalStack only
  SQS_QUEUE_URL: z.string().trim().optional(),

  OTEL_SERVICE_NAME: z.string().trim().min(1),
  OTEL_SERVICE_NAMESPACE: z.string().trim().optional(),
  OTEL_DEPLOYMENT_ENVIRONMENT: z.string().trim().optional(),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().trim().optional(),
  // Read directly from process.env by the OTLP exporter (auth headers).
  OTEL_EXPORTER_OTLP_HEADERS: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.WHATSAPP_DRIVER !== "wati") return;
    for (const key of ["WATI_API_ENDPOINT", "WATI_ACCESS_TOKEN", "WATI_OTP_TEMPLATE_NAME", "WATI_OTP_TEMPLATE_PARAM_NAME"] as const) {
      if (!v[key]) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: "Required when WHATSAPP_DRIVER=wati" });
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment variables: ${parsed.error.message}`);
}
export const env = parsed.data;
