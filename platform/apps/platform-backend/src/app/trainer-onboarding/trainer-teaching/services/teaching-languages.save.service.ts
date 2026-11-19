import { trainerTeachingLanguagesRepository, trainersRepository, withTransaction, type LookupRecord } from "@trainerr/dal";
import type { SaveTeachingLanguagesDto } from "@trainerr/types";
import { logger } from "../../../../logger";
import { resolveLookupChoices } from "../utils/teaching-lookups";

// PUT "Languages you teach in" = the whole list (replace). Picks from the list or typed names
// (pending for an admin to approve, like cities).
export async function saveTeachingLanguages(userId: number, dto: SaveTeachingLanguagesDto): Promise<LookupRecord[]> {
  const languages = await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    const ids = await resolveLookupChoices("languages", dto.languages, userId, tx);
    await trainerTeachingLanguagesRepository.replaceForTrainer(userId, ids, tx);
    return trainerTeachingLanguagesRepository.listForTrainer(userId, tx);
  });
  logger.info("saveTeachingLanguages: done", { userId, count: languages.length });
  return languages;
}
