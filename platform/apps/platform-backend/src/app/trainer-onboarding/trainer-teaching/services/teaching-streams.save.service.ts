import { trainerStreamsRepository, trainersRepository, withTransaction, type LookupRecord } from "@trainerr/dal";
import type { SaveTeachingStreamsDto } from "@trainerr/types";
import { logger } from "../../../../logger";
import { resolveLookupChoices } from "../utils/teaching-lookups";

// PUT "Streams" = the whole list (replace). Picks or typed names (pending).
export async function saveTeachingStreams(userId: number, dto: SaveTeachingStreamsDto): Promise<LookupRecord[]> {
  const streams = await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    const ids = await resolveLookupChoices("streams", dto.streams, userId, tx);
    await trainerStreamsRepository.replaceForTrainer(userId, ids, tx);
    return trainerStreamsRepository.listForTrainer(userId, tx);
  });
  logger.info("saveTeachingStreams: done", { userId, count: streams.length });
  return streams;
}
