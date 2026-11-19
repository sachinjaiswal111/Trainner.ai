CREATE TYPE "public"."audience_type" AS ENUM('k12', 'ug', 'pg', 'working_professionals');--> statement-breakpoint
CREATE TABLE "enum_streams" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_by_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_streams_name" UNIQUE("name"),
	CONSTRAINT "uq_enum_streams_normalized_name" UNIQUE("normalized_name")
);
--> statement-breakpoint
CREATE TABLE "enum_training_kinds" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"is_admin_approved" boolean DEFAULT false NOT NULL,
	"created_by_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_enum_training_kinds_name" UNIQUE("name"),
	CONSTRAINT "uq_enum_training_kinds_normalized_name" UNIQUE("normalized_name")
);
--> statement-breakpoint
CREATE TABLE "trainer_streams" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"stream_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_streams_trainer_id_stream_id" UNIQUE("trainer_id","stream_id")
);
--> statement-breakpoint
CREATE TABLE "trainer_teaching_languages" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"language_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_teaching_languages_trainer_id_language_id" UNIQUE("trainer_id","language_id")
);
--> statement-breakpoint
CREATE TABLE "trainer_training_kinds" (
	"id" serial PRIMARY KEY NOT NULL,
	"trainer_id" integer NOT NULL,
	"training_kind_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_training_kinds_trainer_id_training_kind_id" UNIQUE("trainer_id","training_kind_id")
);
--> statement-breakpoint
ALTER TABLE "enum_languages" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_languages" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "signature_specialization" text;--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" ADD COLUMN "skill_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" ADD COLUMN "skill_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" ADD COLUMN "skill_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "trainer_audiences" ADD COLUMN "audience_type" "audience_type" NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_streams" ADD CONSTRAINT "fk_enum_streams_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enum_training_kinds" ADD CONSTRAINT "fk_enum_training_kinds_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_streams" ADD CONSTRAINT "fk_trainer_streams_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_streams" ADD CONSTRAINT "fk_trainer_streams_stream_id" FOREIGN KEY ("stream_id") REFERENCES "public"."enum_streams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_teaching_languages" ADD CONSTRAINT "fk_trainer_teaching_languages_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_teaching_languages" ADD CONSTRAINT "fk_trainer_teaching_languages_language_id" FOREIGN KEY ("language_id") REFERENCES "public"."enum_languages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_training_kinds" ADD CONSTRAINT "fk_trainer_training_kinds_trainer_id" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_training_kinds" ADD CONSTRAINT "fk_trainer_training_kinds_training_kind_id" FOREIGN KEY ("training_kind_id") REFERENCES "public"."enum_training_kinds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_streams_created_by_user_id" ON "enum_streams" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_enum_training_kinds_created_by_user_id" ON "enum_training_kinds" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_streams_trainer_id" ON "trainer_streams" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_streams_stream_id" ON "trainer_streams" USING btree ("stream_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_teaching_languages_trainer_id" ON "trainer_teaching_languages" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_teaching_languages_language_id" ON "trainer_teaching_languages" USING btree ("language_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_training_kinds_trainer_id" ON "trainer_training_kinds" USING btree ("trainer_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_training_kinds_training_kind_id" ON "trainer_training_kinds" USING btree ("training_kind_id");--> statement-breakpoint
ALTER TABLE "enum_languages" ADD CONSTRAINT "fk_enum_languages_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" ADD CONSTRAINT "fk_trainer_achievement_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" ADD CONSTRAINT "fk_trainer_certification_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" ADD CONSTRAINT "fk_trainer_educational_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_languages_created_by_user_id" ON "enum_languages" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_achievement_skills_skill_id" ON "trainer_achievement_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_certification_skills_skill_id" ON "trainer_certification_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_educational_skills_skill_id" ON "trainer_educational_skills" USING btree ("skill_id");--> statement-breakpoint
ALTER TABLE "enum_languages" ADD CONSTRAINT "uq_enum_languages_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "trainer_skills" ADD CONSTRAINT "uq_trainer_skills_trainer_id_skill_id" UNIQUE("trainer_id","skill_id");