import { trainerSkillsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { SaveTeachingSkillsDto, TeachingSkill } from "@trainerr/types";
import { logger } from "../../../../logger";
import { resolveSkillIds, teachingSkillInUse } from "../utils/teaching-lookups";

// PUT "Skills you can teach" = the WHOLE list (replace), in ONE transaction:
//  - a skill the trainer removed that is still used by an entry (work, training, education,
//    certification, achievement) -> 409 TEACHING_SKILL_IN_USE with where it is used; nothing changes.
//  - otherwise removed skills are deleted, added ones inserted, kept ones get their new proficiency.
export async function saveTeachingSkills(userId: number, dto: SaveTeachingSkillsDto): Promise<TeachingSkill[]> {
  const skills = await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    const current = await trainerSkillsRepository.listForTrainer(userId, tx);
    const ids = await resolveSkillIds(
      dto.skills.map((s) => s.skillName),
      userId,
      tx,
    );

    const keptIds = new Set(ids);
    const removed = current.filter((c) => !keptIds.has(c.skillId));
    if (removed.length > 0) {
      const usages = await trainerSkillsRepository.findUsages(
        userId,
        removed.map((r) => r.skillId),
        tx,
      );
      if (usages.length > 0) throw teachingSkillInUse(removed, usages);
      await trainerSkillsRepository.deleteForTrainer(userId, removed.map((r) => r.skillId), tx);
    }

    await trainerSkillsRepository.upsertForTrainer(
      userId,
      dto.skills.map((s, i) => ({ skillId: ids[i]!, proficiencyLevel: s.proficiencyLevel })),
      tx,
    );
    return trainerSkillsRepository.listForTrainer(userId, tx);
  });
  logger.info("saveTeachingSkills: done", { userId, count: skills.length });
  return skills.map(({ skillId, name, proficiencyLevel }) => ({ skillId, name, proficiencyLevel }));
}
