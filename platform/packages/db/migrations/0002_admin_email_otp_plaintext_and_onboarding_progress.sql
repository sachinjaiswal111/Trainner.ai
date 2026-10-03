-- auth_otps: admin sign-in moves to email + OTP, OTPs are stored in plaintext
-- (TEMPORARY V1 decision - revisit before production). Outstanding OTPs are
-- short-lived and their hashed codes can't be checked against plaintext, so
-- they are discarded instead of migrated.
DELETE FROM "auth_otps";--> statement-breakpoint
ALTER TABLE "auth_otps" ALTER COLUMN "purpose" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."otp_purpose";--> statement-breakpoint
CREATE TYPE "public"."otp_purpose" AS ENUM('admin_login', 'trainer_auth');--> statement-breakpoint
ALTER TABLE "auth_otps" ALTER COLUMN "purpose" SET DATA TYPE "public"."otp_purpose" USING "purpose"::"public"."otp_purpose";--> statement-breakpoint
ALTER TABLE "auth_otps" RENAME COLUMN "phone" TO "recipient";--> statement-breakpoint
ALTER TABLE "auth_otps" RENAME COLUMN "code_hash" TO "code";--> statement-breakpoint
ALTER INDEX "idx_auth_otps_phone_purpose_created_at" RENAME TO "idx_auth_otps_recipient_purpose_created_at";--> statement-breakpoint
-- trainers: onboarding progress. current_onboarding_step is the single source
-- of truth; schema.js's last_completed_step is dropped (derived instead).
CREATE TYPE "public"."onboarding_status" AS ENUM('not_started', 'in_progress', 'completed');--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "onboarding_status" "onboarding_status" DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "current_onboarding_step" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "chk_trainers_current_onboarding_step" CHECK ("trainers"."current_onboarding_step" BETWEEN 1 AND 7);
