-- users: phone is the WhatsApp number - renamed (data kept), with its unique constraint.
ALTER TABLE "users" RENAME COLUMN "phone" TO "whatsapp_number";--> statement-breakpoint
ALTER TABLE "users" RENAME CONSTRAINT "uq_users_phone" TO "uq_users_whatsapp_number";--> statement-breakpoint
-- users: onboarding_step is the single source of truth for progress, on every
-- user (1..7 = step to resume, 8 = completed). Replaces trainers.onboarding_status
-- + trainers.current_onboarding_step.
ALTER TABLE "users" ADD COLUMN "onboarding_step" smallint DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "chk_users_onboarding_step" CHECK ("users"."onboarding_step" BETWEEN 1 AND 8);--> statement-breakpoint
-- trainers: the WhatsApp number and onboarding progress now live on users.
ALTER TABLE "trainers" DROP CONSTRAINT "uq_trainers_whatsapp_number";--> statement-breakpoint
ALTER TABLE "trainers" DROP CONSTRAINT "chk_trainers_current_onboarding_step";--> statement-breakpoint
ALTER TABLE "trainers" DROP COLUMN "whatsapp_number";--> statement-breakpoint
ALTER TABLE "trainers" DROP COLUMN "whatsapp_same_as_phone";--> statement-breakpoint
ALTER TABLE "trainers" DROP COLUMN "onboarding_status";--> statement-breakpoint
ALTER TABLE "trainers" DROP COLUMN "current_onboarding_step";--> statement-breakpoint
DROP TYPE "public"."onboarding_status";
