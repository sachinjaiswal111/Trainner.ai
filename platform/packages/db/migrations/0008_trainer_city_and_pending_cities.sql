ALTER TABLE "enum_cities" DROP CONSTRAINT "uq_enum_cities_name";--> statement-breakpoint
ALTER TABLE "enum_cities" DROP CONSTRAINT "uq_enum_cities_normalized_name";--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "about" text;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "city_id" integer;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "fk_trainers_city_id" FOREIGN KEY ("city_id") REFERENCES "public"."enum_cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_trainers_city_id" ON "trainers" USING btree ("city_id");--> statement-breakpoint
ALTER TABLE "enum_cities" DROP COLUMN "lat";--> statement-breakpoint
ALTER TABLE "enum_cities" DROP COLUMN "long";--> statement-breakpoint
ALTER TABLE "enum_cities" ADD CONSTRAINT "uq_enum_cities_state_id_normalized_name" UNIQUE("state_id","normalized_name");--> statement-breakpoint
ALTER TABLE "strict_enum_states" ADD CONSTRAINT "uq_strict_enum_states_country_id_name" UNIQUE("country_id","name");