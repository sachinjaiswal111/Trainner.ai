ALTER TABLE "trainer_educations" ALTER COLUMN "certificate_url" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_fields_of_study" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_fields_of_study" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_specializations" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_specializations" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD COLUMN "grade_type" text;--> statement-breakpoint
ALTER TABLE "enum_fields_of_study" ADD CONSTRAINT "fk_enum_fields_of_study_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_specializations" ADD CONSTRAINT "fk_enum_specializations_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_fields_of_study_created_by_user_id" ON "enum_fields_of_study" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_enum_specializations_created_by_user_id" ON "enum_specializations" USING btree ("created_by_user_id");--> statement-breakpoint
ALTER TABLE "enum_fields_of_study" ADD CONSTRAINT "uq_enum_fields_of_study_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "enum_specializations" ADD CONSTRAINT "uq_enum_specializations_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "trainer_educations" ADD CONSTRAINT "chk_trainer_educations_grade_type" CHECK (("trainer_educations"."grade_type" IS NULL AND "trainer_educations"."percentage" IS NULL) OR ("trainer_educations"."grade_type" = 'percentage' AND "trainer_educations"."percentage" > 0 AND "trainer_educations"."percentage" <= 100) OR ("trainer_educations"."grade_type" = 'cgpa' AND "trainer_educations"."percentage" > 0 AND "trainer_educations"."percentage" <= 10));