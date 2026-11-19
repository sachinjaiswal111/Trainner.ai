CREATE TABLE "trainer_training_delivered_skills" (
	"id" serial PRIMARY KEY NOT NULL,
	"training_delivery_id" integer NOT NULL,
	"skill_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_trainer_training_delivered_skills_training_delivery_id_skill_id" UNIQUE("training_delivery_id","skill_id")
);
--> statement-breakpoint
ALTER TABLE "enum_skills" ADD COLUMN "normalized_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "enum_skills" ADD COLUMN "created_by_user_id" integer;--> statement-breakpoint
ALTER TABLE "trainer_work_skills" ADD COLUMN "skill_id" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "trainer_training_delivered_skills" ADD CONSTRAINT "fk_trainer_training_delivered_skills_training_delivery_id" FOREIGN KEY ("training_delivery_id") REFERENCES "public"."trainer_trainings_delivered"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_training_delivered_skills" ADD CONSTRAINT "fk_trainer_training_delivered_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_trainer_training_delivered_skills_training_delivery_id" ON "trainer_training_delivered_skills" USING btree ("training_delivery_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_training_delivered_skills_skill_id" ON "trainer_training_delivered_skills" USING btree ("skill_id");--> statement-breakpoint
ALTER TABLE "enum_skills" ADD CONSTRAINT "fk_enum_skills_created_by_user_id" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainer_work_skills" ADD CONSTRAINT "fk_trainer_work_skills_skill_id" FOREIGN KEY ("skill_id") REFERENCES "public"."enum_skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_enum_skills_created_by_user_id" ON "enum_skills" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_trainer_work_skills_skill_id" ON "trainer_work_skills" USING btree ("skill_id");--> statement-breakpoint
ALTER TABLE "enum_skills" ADD CONSTRAINT "uq_enum_skills_normalized_name" UNIQUE("normalized_name");--> statement-breakpoint
ALTER TABLE "trainer_work_skills" ADD CONSTRAINT "uq_trainer_work_skills_work_experience_id_skill_id" UNIQUE("work_experience_id","skill_id");