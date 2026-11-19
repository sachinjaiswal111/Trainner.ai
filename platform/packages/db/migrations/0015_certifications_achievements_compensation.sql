ALTER TABLE "enum_certifications" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_certifications" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_issuers" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_issuers" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "trainer_achievements" ADD COLUMN "awarded_by" text NOT NULL;--> statement-breakpoint
ALTER TABLE "trainer_achievements" ADD COLUMN "proof_url" text;--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD COLUMN "credential_id" text;--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD COLUMN "certificate_file_url" text;--> statement-breakpoint
ALTER TABLE "trainer_expected_compensation" ADD COLUMN "is_negotiable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_certifications" ADD CONSTRAINT "fk_enum_certifications_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_issuers" ADD CONSTRAINT "fk_enum_issuers_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_certifications_created_by_user_id" ON "enum_certifications" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_enum_issuers_created_by_user_id" ON "enum_issuers" USING btree ("created_by_user_id");--> statement-breakpoint
ALTER TABLE "enum_certifications" ADD CONSTRAINT "uq_enum_certifications_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "enum_issuers" ADD CONSTRAINT "uq_enum_issuers_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "trainer_certifications" ADD CONSTRAINT "chk_trainer_certifications_proof" CHECK ("trainer_certifications"."certificate_file_url" IS NOT NULL OR "trainer_certifications"."url" IS NOT NULL);