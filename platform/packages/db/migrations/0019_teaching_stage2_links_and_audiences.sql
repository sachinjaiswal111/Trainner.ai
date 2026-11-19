ALTER TABLE "trainer_achievement_skills" DROP CONSTRAINT "fk_trainer_achievement_skills_trainer_skill_id";
--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" DROP CONSTRAINT "fk_trainer_certification_skills_trainer_skill_id";
--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" DROP CONSTRAINT "fk_trainer_educational_skills_trainer_skill_id";
--> statement-breakpoint
DROP INDEX "idx_trainer_achievement_skills_trainer_skill_id";--> statement-breakpoint
DROP INDEX "idx_trainer_certification_skills_trainer_skill_id";--> statement-breakpoint
DROP INDEX "idx_trainer_educational_skills_trainer_skill_id";--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" DROP COLUMN "trainer_skill_id";--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" DROP COLUMN "trainer_skill_id";--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" DROP COLUMN "trainer_skill_id";--> statement-breakpoint
ALTER TABLE "trainer_audiences" DROP COLUMN "audience_level";--> statement-breakpoint
ALTER TABLE "trainer_achievement_skills" ADD CONSTRAINT "uq_trainer_achievement_skills_trainer_achievement_id_skill_id" UNIQUE("trainer_achievement_id","skill_id");--> statement-breakpoint
ALTER TABLE "trainer_certification_skills" ADD CONSTRAINT "uq_trainer_certification_skills_certification_id_skill_id" UNIQUE("certification_id","skill_id");--> statement-breakpoint
ALTER TABLE "trainer_educational_skills" ADD CONSTRAINT "uq_trainer_educational_skills_education_id_skill_id" UNIQUE("education_id","skill_id");--> statement-breakpoint
ALTER TABLE "trainer_audiences" ADD CONSTRAINT "uq_trainer_audiences_trainer_id_audience_type" UNIQUE("trainer_id","audience_type");