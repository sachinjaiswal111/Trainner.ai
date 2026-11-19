import { and, asc, eq, inArray, sql } from "drizzle-orm";
import {
  enumCertifications,
  enumCompanies,
  enumDegreeTypes,
  enumDesignations,
  enumFieldsOfStudy,
  enumSkills,
  trainerAchievementSkills,
  trainerAchievements,
  trainerCertificationSkills,
  trainerCertifications,
  trainerEducationalSkills,
  trainerEducations,
  trainerSkills,
  trainerTrainingDeliveredSkills,
  trainerTrainingsDelivered,
  trainerWorkExperiences,
  trainerWorkSkills,
} from "@trainerr/db";
import { withSpan } from "@trainerr/tracing";
import { getDb, type DbClient } from "../client";

// trainer_skills = "Skills you can teach" (skill + proficiency 1..5). EVERY read/write is scoped to the
// trainer (trainer_id = the session user).
const ATTRS = { "db.system": "postgresql", "db.sql.table": "trainer_skills" } as const;

export interface TeachingSkillRecord {
  skillId: number;
  name: string;
  proficiencyLevel: number;
}

// One entry (work / training / education / certification / achievement) that still uses a skill.
export interface SkillUsageRecord {
  skillId: number;
  section: "work-experience" | "training-experience" | "education" | "certification" | "achievement";
  title: string;
}

export async function listForTrainer(trainerId: number, db: DbClient = getDb()): Promise<TeachingSkillRecord[]> {
  return withSpan("db.trainer_skills.listForTrainer", async () => {
    return db
      .select({ skillId: trainerSkills.skillId, name: enumSkills.name, proficiencyLevel: trainerSkills.proficiencyLevel })
      .from(trainerSkills)
      .innerJoin(enumSkills, eq(enumSkills.id, trainerSkills.skillId))
      .where(eq(trainerSkills.trainerId, trainerId))
      .orderBy(asc(enumSkills.normalizedName));
  }, ATTRS);
}

// Every entry of THIS trainer that uses one of `skillIds`, with a readable title. Five plain queries
// (one per entry table) - used to refuse removing a skill that is still in use.
export async function findUsages(trainerId: number, skillIds: number[], db: DbClient = getDb()): Promise<SkillUsageRecord[]> {
  return withSpan("db.trainer_skills.findUsages", async () => {
    if (skillIds.length === 0) return [];
    const [work, training, education, certification, achievement] = await Promise.all([
      db
        .select({
          skillId: trainerWorkSkills.skillId,
          title: sql<string>`${enumDesignations.name} || ' at ' || ${enumCompanies.name}`,
        })
        .from(trainerWorkSkills)
        .innerJoin(trainerWorkExperiences, eq(trainerWorkExperiences.id, trainerWorkSkills.workExperienceId))
        .innerJoin(enumDesignations, eq(enumDesignations.id, trainerWorkExperiences.designationId))
        .innerJoin(enumCompanies, eq(enumCompanies.id, trainerWorkExperiences.companyId))
        .where(and(eq(trainerWorkExperiences.trainerId, trainerId), inArray(trainerWorkSkills.skillId, skillIds))),
      db
        .select({ skillId: trainerTrainingDeliveredSkills.skillId, title: trainerTrainingsDelivered.title })
        .from(trainerTrainingDeliveredSkills)
        .innerJoin(trainerTrainingsDelivered, eq(trainerTrainingsDelivered.id, trainerTrainingDeliveredSkills.trainingDeliveryId))
        .where(and(eq(trainerTrainingsDelivered.trainerId, trainerId), inArray(trainerTrainingDeliveredSkills.skillId, skillIds))),
      db
        .select({
          skillId: trainerEducationalSkills.skillId,
          title: sql<string>`${enumDegreeTypes.name} || ' in ' || ${enumFieldsOfStudy.name}`,
        })
        .from(trainerEducationalSkills)
        .innerJoin(trainerEducations, eq(trainerEducations.id, trainerEducationalSkills.educationId))
        .innerJoin(enumDegreeTypes, eq(enumDegreeTypes.id, trainerEducations.degreeTypeId))
        .innerJoin(enumFieldsOfStudy, eq(enumFieldsOfStudy.id, trainerEducations.fieldOfStudyId))
        .where(and(eq(trainerEducations.trainerId, trainerId), inArray(trainerEducationalSkills.skillId, skillIds))),
      db
        .select({ skillId: trainerCertificationSkills.skillId, title: enumCertifications.name })
        .from(trainerCertificationSkills)
        .innerJoin(trainerCertifications, eq(trainerCertifications.id, trainerCertificationSkills.certificationId))
        .innerJoin(enumCertifications, eq(enumCertifications.id, trainerCertifications.certificationId))
        .where(and(eq(trainerCertifications.trainerId, trainerId), inArray(trainerCertificationSkills.skillId, skillIds))),
      db
        .select({ skillId: trainerAchievementSkills.skillId, title: trainerAchievements.title })
        .from(trainerAchievementSkills)
        .innerJoin(trainerAchievements, eq(trainerAchievements.id, trainerAchievementSkills.trainerAchievementId))
        .where(and(eq(trainerAchievements.trainerId, trainerId), inArray(trainerAchievementSkills.skillId, skillIds))),
    ]);
    return [
      ...work.map((r) => ({ ...r, section: "work-experience" as const })),
      ...training.map((r) => ({ ...r, section: "training-experience" as const })),
      ...education.map((r) => ({ ...r, section: "education" as const })),
      ...certification.map((r) => ({ ...r, section: "certification" as const })),
      ...achievement.map((r) => ({ ...r, section: "achievement" as const })),
    ];
  }, ATTRS);
}

// Removes these skills from the trainer's teaching list. Callers check findUsages first.
export async function deleteForTrainer(trainerId: number, skillIds: number[], db: DbClient = getDb()): Promise<void> {
  return withSpan("db.trainer_skills.deleteForTrainer", async () => {
    if (skillIds.length === 0) return;
    await db.delete(trainerSkills).where(and(eq(trainerSkills.trainerId, trainerId), inArray(trainerSkills.skillId, skillIds)));
  }, ATTRS);
}

// Adds the skills, or updates the proficiency of one already listed (the pair is unique).
export async function upsertForTrainer(
  trainerId: number,
  items: { skillId: number; proficiencyLevel: number }[],
  db: DbClient = getDb(),
): Promise<void> {
  return withSpan("db.trainer_skills.upsertForTrainer", async () => {
    if (items.length === 0) return;
    await db
      .insert(trainerSkills)
      .values(items.map((item) => ({ ...item, trainerId })))
      .onConflictDoUpdate({
        target: [trainerSkills.trainerId, trainerSkills.skillId],
        set: { proficiencyLevel: sql`excluded.proficiency_level`, updatedAt: new Date() },
      });
  }, ATTRS);
}
