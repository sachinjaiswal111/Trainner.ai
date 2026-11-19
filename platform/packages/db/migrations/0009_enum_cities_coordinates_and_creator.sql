ALTER TABLE "enum_cities" ADD COLUMN "latitude" numeric;--> statement-breakpoint
ALTER TABLE "enum_cities" ADD COLUMN "longitude" numeric;--> statement-breakpoint
ALTER TABLE "enum_cities" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "enum_cities" ADD CONSTRAINT "fk_enum_cities_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_cities_created_by_user_id" ON "enum_cities" USING btree ("created_by_user_id");