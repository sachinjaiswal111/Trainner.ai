ALTER TABLE "trainers" ALTER COLUMN "first_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ALTER COLUMN "onboarding_path" SET DEFAULT 'self_serve';--> statement-breakpoint
ALTER TABLE "trainers" ALTER COLUMN "application_status" SET DEFAULT 'submitted';