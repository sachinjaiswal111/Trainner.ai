ALTER TABLE "enum_institutions" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_institutions" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_institutions" ADD CONSTRAINT "fk_enum_institutions_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_institutions_created_by_user_id" ON "enum_institutions" USING btree ("created_by_user_id");--> statement-breakpoint
ALTER TABLE "enum_institutions" ADD CONSTRAINT "uq_enum_institutions_normalized_name" UNIQUE("normalized_name");