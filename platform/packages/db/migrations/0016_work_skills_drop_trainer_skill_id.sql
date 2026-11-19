ALTER TABLE "trainer_work_skills" DROP CONSTRAINT "fk_trainer_work_skills_trainer_skill_id";
--> statement-breakpoint
DROP INDEX "idx_trainer_work_skills_trainer_skill_id";--> statement-breakpoint
ALTER TABLE "trainer_work_skills" DROP COLUMN "trainer_skill_id";