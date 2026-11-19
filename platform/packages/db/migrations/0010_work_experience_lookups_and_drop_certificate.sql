ALTER TABLE "enum_companies" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_companies" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_designations" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_designations" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_companies" ADD CONSTRAINT "fk_enum_companies_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_designations" ADD CONSTRAINT "fk_enum_designations_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_companies_created_by_user_id" ON "enum_companies" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_enum_designations_created_by_user_id" ON "enum_designations" USING btree ("created_by_user_id");--> statement-breakpoint
ALTER TABLE "trainer_work_experiences" DROP COLUMN "certificate_url";--> statement-breakpoint
ALTER TABLE "enum_companies" ADD CONSTRAINT "uq_enum_companies_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "enum_designations" ADD CONSTRAINT "uq_enum_designations_normalized_name" UNIQUE("normalized_name");