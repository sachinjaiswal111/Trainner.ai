import { check, foreignKey, index, integer, pgTable, serial, smallint, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { timestamps } from "./_columns";
import { enumSkills } from "./lookups";
import {
  trainerAchievements,
  trainerCertifications,
  trainerEducations,
  trainerTrainingsDelivered,
  trainerWorkExperiences,
} from "./trainer-experience";
import { trainers } from "./trainers";

// A trainer's skill (with self-rated proficiency). The *_skills link tables
// below attach these trainer skills to the evidence that backs them.
export const TRAINER_SKILLS_CONSTRAINTS = {
  UQ_TRAINER_SKILL: { key: "uq_trainer_skills_trainer_id_skill_id", message: "This skill is already on your list" },
} as const;

// The skills the trainer CAN TEACH, with self-rated proficiency (step 4 "Skills you can teach").
// The unique pair is an addition beyond schema.js (the architecture skill's open item, now decided).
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
    unique(TRAINER_SKILLS_CONSTRAINTS.UQ_TRAINER_SKILL.key).on(t.trainerId, t.skillId),
    index("idx_trainer_skills_trainer_id").on(t.trainerId),
    index("idx_trainer_skills_skill_id").on(t.skillId),
    check("chk_trainer_skills_proficiency_level", sql`${t.proficiencyLevel} BETWEEN 1 AND 5`),
  ],
);

export const TRAINER_WORK_SKILLS_CONSTRAINTS = {
  UQ_WORK_EXPERIENCE_SKILL: { key: "uq_trainer_work_skills_work_experience_id_skill_id", message: "This skill is already on this entry" },
} as const;

export const trainerWorkSkills = pgTable(
  "trainer_work_skills",
  {
    id: serial("id").primaryKey(),
    workExperienceId: integer("work_experience_id").notNull(),
    // Deviation from schema.js (user decision, migrations 0016/0017): links straight to the skill
    // (enum_skills), not to a trainer_skills row - no proficiency involved here.
    skillId: integer("skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_work_skills_work_experience_id", columns: [t.workExperienceId], foreignColumns: [trainerWorkExperiences.id] }),
    foreignKey({ name: "fk_trainer_work_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    unique(TRAINER_WORK_SKILLS_CONSTRAINTS.UQ_WORK_EXPERIENCE_SKILL.key).on(t.workExperienceId, t.skillId),
    index("idx_trainer_work_skills_work_experience_id").on(t.workExperienceId),
    index("idx_trainer_work_skills_skill_id").on(t.skillId),
  ],
);

export const TRAINER_TRAINING_DELIVERED_SKILLS_CONSTRAINTS = {
  UQ_TRAINING_DELIVERY_SKILL: {
    key: "uq_trainer_training_delivered_skills_training_delivery_id_skill_id",
    message: "This skill is already on this entry",
  },
} as const;

// Addition beyond schema.js (migration 0017): the skills a trainer TAUGHT in one training
// delivered (trainer_trainings_delivered) - same shape as trainer_work_skills.
export const trainerTrainingDeliveredSkills = pgTable(
  "trainer_training_delivered_skills",
  {
    id: serial("id").primaryKey(),
    trainingDeliveryId: integer("training_delivery_id").notNull(),
    skillId: integer("skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({
      name: "fk_trainer_training_delivered_skills_training_delivery_id",
      columns: [t.trainingDeliveryId],
      foreignColumns: [trainerTrainingsDelivered.id],
    }),
    foreignKey({ name: "fk_trainer_training_delivered_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    unique(TRAINER_TRAINING_DELIVERED_SKILLS_CONSTRAINTS.UQ_TRAINING_DELIVERY_SKILL.key).on(t.trainingDeliveryId, t.skillId),
    index("idx_trainer_training_delivered_skills_training_delivery_id").on(t.trainingDeliveryId),
    index("idx_trainer_training_delivered_skills_skill_id").on(t.skillId),
  ],
);

export const TRAINER_EDUCATIONAL_SKILLS_CONSTRAINTS = {
  UQ_EDUCATION_SKILL: { key: "uq_trainer_educational_skills_education_id_skill_id", message: "This skill is already on this education" },
} as const;

export const TRAINER_CERTIFICATION_SKILLS_CONSTRAINTS = {
  UQ_CERTIFICATION_SKILL: { key: "uq_trainer_certification_skills_certification_id_skill_id", message: "This skill is already on this certification" },
} as const;

export const TRAINER_ACHIEVEMENT_SKILLS_CONSTRAINTS = {
  UQ_ACHIEVEMENT_SKILL: { key: "uq_trainer_achievement_skills_trainer_achievement_id_skill_id", message: "This skill is already on this achievement" },
} as const;

// Education / certification / achievement skill links point at enum_skills (the skill catalogue),
// NOT at trainer_skills: a teaching-skill row is never a dependency of an entry. Migration 0018 added
// skill_id beside the old column; 0019 drops the old column and adds the unique pairs.
export const trainerEducationalSkills = pgTable(
  "trainer_educational_skills",
  {
    id: serial("id").primaryKey(),
    educationId: integer("education_id").notNull(),
    skillId: integer("skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_educational_skills_education_id", columns: [t.educationId], foreignColumns: [trainerEducations.id] }),
    foreignKey({ name: "fk_trainer_educational_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    unique(TRAINER_EDUCATIONAL_SKILLS_CONSTRAINTS.UQ_EDUCATION_SKILL.key).on(t.educationId, t.skillId),
    index("idx_trainer_educational_skills_education_id").on(t.educationId),
    index("idx_trainer_educational_skills_skill_id").on(t.skillId),
  ],
);

export const trainerCertificationSkills = pgTable(
  "trainer_certification_skills",
  {
    id: serial("id").primaryKey(),
    certificationId: integer("certification_id").notNull(),
    skillId: integer("skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_certification_skills_certification_id", columns: [t.certificationId], foreignColumns: [trainerCertifications.id] }),
    foreignKey({ name: "fk_trainer_certification_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    unique(TRAINER_CERTIFICATION_SKILLS_CONSTRAINTS.UQ_CERTIFICATION_SKILL.key).on(t.certificationId, t.skillId),
    index("idx_trainer_certification_skills_certification_id").on(t.certificationId),
    index("idx_trainer_certification_skills_skill_id").on(t.skillId),
  ],
);

export const trainerAchievementSkills = pgTable(
  "trainer_achievement_skills",
  {
    id: serial("id").primaryKey(),
    trainerAchievementId: integer("trainer_achievement_id").notNull(),
    skillId: integer("skill_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    foreignKey({ name: "fk_trainer_achievement_skills_trainer_achievement_id", columns: [t.trainerAchievementId], foreignColumns: [trainerAchievements.id] }),
    foreignKey({ name: "fk_trainer_achievement_skills_skill_id", columns: [t.skillId], foreignColumns: [enumSkills.id] }),
    unique(TRAINER_ACHIEVEMENT_SKILLS_CONSTRAINTS.UQ_ACHIEVEMENT_SKILL.key).on(t.trainerAchievementId, t.skillId),
    index("idx_trainer_achievement_skills_trainer_achievement_id").on(t.trainerAchievementId),
    index("idx_trainer_achievement_skills_skill_id").on(t.skillId),
  ],
);

