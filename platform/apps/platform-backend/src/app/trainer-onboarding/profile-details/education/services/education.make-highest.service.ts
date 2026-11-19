import { educationsRepository, trainersRepository, withTransaction } from "@trainerr/dal";
import type { Education } from "@trainerr/types";
import { logger } from "../../../../../logger";
import { educationNotFound } from "../utils/not-found";
import { listEducations } from "./education.list.service";

// Moves one entry to the top of the list (= the trainer's highest degree). Under the
// trainers-row lock, so two parallel reorders can't interleave. Answers the new list.
export async function makeHighestEducation(userId: number, id: number): Promise<Education[]> {
  await withTransaction(async (tx) => {
    await trainersRepository.ensureTrainerForUpdate(userId, tx);
    if (!(await educationsRepository.makeHighestForTrainer(id, userId, tx))) throw educationNotFound();
  });
  logger.info("makeHighestEducation: done", { userId, id });
  return listEducations(userId);
}
