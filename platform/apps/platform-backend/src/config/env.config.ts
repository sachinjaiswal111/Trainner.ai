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
  // User (trainer/buyer) session JWT lifetime - also the cookie maxAge.
  USER_SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(7 * 24 * 60 * 60),

  // Admin sign-in OTPs are emailed. console = log locally (NOT sent; refused
  // when APP_ENV=production); ses = AWS SES.
  EMAIL_DRIVER: z.enum(["console", "ses"]).default("console"),
  // Required when EMAIL_DRIVER=ses: a verified SES identity.
  EMAIL_FROM_ADDRESS: z.string().trim().email().optional(),
  EMAIL_FROM_NAME: z.string().trim().min(1).default("Trainerr"),
  // Defaults to AWS_REGION.
  SES_REGION: z.string().trim().min(1).optional(),
  SES_CONFIGURATION_SET: z.string().trim().min(1).optional(),
  // Optional SES-only keys (both or neither). When unset, the AWS SDK default
  // credential chain is used (AWS_ACCESS_KEY_ID/..., shared config, IAM role).
  SES_ACCESS_KEY_ID: z.string().trim().min(1).optional(),
  SES_SECRET_ACCESS_KEY: z.string().trim().min(1).optional(),

  WHATSAPP_DRIVER: z.enum(["console", "wati"]).default("console"),
  // Required when WHATSAPP_DRIVER=wati (checked below).
  WATI_API_ENDPOINT: z.string().trim().url().optional(),
  WATI_ACCESS_TOKEN: z.string().trim().min(1).optional(),
  WATI_OTP_TEMPLATE_NAME: z.string().trim().min(1).optional(),
  WATI_OTP_TEMPLATE_PARAM_NAME: z.string().trim().min(1).optional(),
  WATI_BROADCAST_NAME: z.string().trim().min(1).default("trainerr_otp"),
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

  // File uploads. S3 = LocalStack in development (AWS_ENDPOINT_URL_OVERRIDE set,
  // bucket created by scripts/localstack-init); real S3 = drop the override +
  // real keys + real bucket. Same code either way.
  S3_BUCKET: z.string().trim().min(1).default("trainerr-uploads"),
  // Defaults to AWS_REGION.
  S3_REGION: z.string().trim().min(1).optional(),
  // Multer writes uploads here first; relative = from the app's working dir.
  UPLOAD_TEMP_DIR: z.string().trim().min(1).default("tmp/uploads"),
  // Lifetime of the signed resume download link in the upload response.
  RESUME_DOWNLOAD_URL_TTL_SECONDS: z.coerce.number().int().positive().default(15 * 60),
  // Lifetime of the signed profile-photo VIEW link (inline, used as <img src>).
  AVATAR_URL_TTL_SECONDS: z.coerce.number().int().positive().default(15 * 60),
  // Lifetime of the signed work-experience proof DOWNLOAD link.
  PROOF_DOWNLOAD_URL_TTL_SECONDS: z.coerce.number().int().positive().default(15 * 60),

  OTEL_SERVICE_NAME: z.string().trim().min(1),
  OTEL_SERVICE_NAMESPACE: z.string().trim().optional(),
  OTEL_DEPLOYMENT_ENVIRONMENT: z.string().trim().optional(),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().trim().optional(),
  // No OTLP endpoint: "true" prints every span to stdout (very noisy, can freeze a Windows
  // terminal), "false" (default) drops them. winston logs print either way.
  // Not z.coerce.boolean(): it turns the string "false" into true.
  OTEL_CONSOLE_SPANS: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
  // Read directly from process.env by the OTLP exporter (auth headers).
  OTEL_EXPORTER_OTLP_HEADERS: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.EMAIL_DRIVER === "ses") {
      if (!v.EMAIL_FROM_ADDRESS) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["EMAIL_FROM_ADDRESS"], message: "Required when EMAIL_DRIVER=ses" });
      }
      if (!v.SES_ACCESS_KEY_ID !== !v.SES_SECRET_ACCESS_KEY) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["SES_ACCESS_KEY_ID"], message: "Set both SES_ACCESS_KEY_ID and SES_SECRET_ACCESS_KEY, or neither" });
      }
    }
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
