import { check, foreignKey, index, integer, pgTable, serial, smallint } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { timestamps } from "./_columns";
import { enumSkills } from "./lookups";
import {
  trainerAchievements,
  trainerCertifications,
  trainerEducations,
  trainerWorkExperiences,
} from "./trainer-experience";
import { trainers } from "./trainers";

// A trainer's skill (with self-rated proficiency). The *_skills link tables
// below attach these trainer skills to the evidence that backs them.
export const trainerSkills = pgTable(
  "trainer_skills",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    skillId: integer("skill_id").notNull(),
    proficiencyLevel: smallint("proficiency_level").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_skills_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    index("idx_trainer_skills_trainer_id").on(t.trainerId),
    index("idx_trainer_skills_skill_id").on(t.skillId),
    check("chk_trainer_skills_proficiency_level", sql`${t.proficiencyLevel} BETWEEN 1 AND 5`),
  ],
);

export const trainerWorkSkills = pgTable(
  "trainer_work_skills",
  {
    id: serial("id").primaryKey(),
    workExperienceId: integer("work_experience_id").notNull(),
    trainerSkillId: integer("trainer_skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_work_skills_work_experience_id", columns: [t.workExperienceId], foreignColumns: [trainerWorkExperiences.id] }),
    foreignKey({ name: "fk_trainer_work_skills_trainer_skill_id", columns: [t.trainerSkillId], foreignColumns: [trainerSkills.id] }),
    index("idx_trainer_work_skills_work_experience_id").on(t.workExperienceId),
    index("idx_trainer_work_skills_trainer_skill_id").on(t.trainerSkillId),
  ],
);

export const trainerEducationalSkills = pgTable(
  "trainer_educational_skills",
  {
    id: serial("id").primaryKey(),
    educationId: integer("education_id").notNull(),
    trainerSkillId: integer("trainer_skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_educational_skills_education_id", columns: [t.educationId], foreignColumns: [trainerEducations.id] }),
    foreignKey({ name: "fk_trainer_educational_skills_trainer_skill_id", columns: [t.trainerSkillId], foreignColumns: [trainerSkills.id] }),
    index("idx_trainer_educational_skills_education_id").on(t.educationId),
    index("idx_trainer_educational_skills_trainer_skill_id").on(t.trainerSkillId),
  ],
);

export const trainerCertificationSkills = pgTable(
  "trainer_certification_skills",
  {
    id: serial("id").primaryKey(),
    certificationId: integer("certification_id").notNull(),
    trainerSkillId: integer("trainer_skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_certification_skills_certification_id", columns: [t.certificationId], foreignColumns: [trainerCertifications.id] }),
    foreignKey({ name: "fk_trainer_certification_skills_trainer_skill_id", columns: [t.trainerSkillId], foreignColumns: [trainerSkills.id] }),
    index("idx_trainer_certification_skills_certification_id").on(t.certificationId),
    index("idx_trainer_certification_skills_trainer_skill_id").on(t.trainerSkillId),
  ],
);

export const trainerAchievementSkills = pgTable(
  "trainer_achievement_skills",
  {
    id: serial("id").primaryKey(),
    trainerAchievementId: integer("trainer_achievement_id").notNull(),
    trainerSkillId: integer("trainer_skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_achievement_skills_trainer_achievement_id", columns: [t.trainerAchievementId], foreignColumns: [trainerAchievements.id] }),
    foreignKey({ name: "fk_trainer_achievement_skills_trainer_skill_id", columns: [t.trainerSkillId], foreignColumns: [trainerSkills.id] }),
    index("idx_trainer_achievement_skills_trainer_achievement_id").on(t.trainerAchievementId),
    index("idx_trainer_achievement_skills_trainer_skill_id").on(t.trainerSkillId),
  ],
);

// Teachable topics. At least one is required for review submission.
export const trainerTrainingTopics = pgTable(
  "trainer_training_topics",
  {
    id: serial("id").primaryKey(),
    trainerId: integer("trainer_id").notNull(),
    trainerSkillId: integer("trainer_skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_training_topics_trainer_id", columns: [t.trainerId], foreignColumns: [trainers.userId] }),
    foreignKey({ name: "fk_trainer_training_topics_trainer_skill_id", columns: [t.trainerSkillId], foreignColumns: [trainerSkills.id] }),
    index("idx_trainer_training_topics_trainer_id").on(t.trainerId),
    index("idx_trainer_training_topics_trainer_skill_id").on(t.trainerSkillId),
  ],
);
