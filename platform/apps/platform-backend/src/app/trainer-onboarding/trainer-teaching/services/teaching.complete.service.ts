import { trainerAudiencesRepository, trainerSkillsRepository, trainersRepository, usersRepository, withTransaction } from "@trainerr/dal";
import { AppError } from "@trainerr/http";
import { API_ERROR_CODE, TEACHING_NEXT_STEP, type OnboardingIncompleteItem } from "@trainerr/types";
import { logger } from "../../../../logger";

// "Continue" on step 4. ONE transaction: the trainers row is LOCKED, the required teaching sections are
// checked (at least one skill, at least one audience), then users.onboarding_step moves to 5 (GREATEST,
// never back). Returns the new step; the CONTROLLER re-issues the session cookie with it.
export async function completeTeaching(userId: number): Promise<number> {
  const step = await withTransaction(async (tx) => {
    if (!(await trainersRepository.lockExistingTrainer(userId, tx))) {
      throw incomplete([{ section: "resume", message: "Upload your resume first" }]);
    }
    const missing: OnboardingIncompleteItem[] = [];
    if ((await trainerSkillsRepository.listForTrainer(userId, tx)).length === 0) {
      missing.push({ section: "teaching-skills", message: "Add at least one skill you can teach" });
    }
    if ((await trainerAudiencesRepository.listForTrainer(userId, tx)).length === 0) {
      missing.push({ section: "audiences", message: "Choose at least one audience you train" });
    }
    if (missing.length > 0) throw incomplete(missing);
    return usersRepository.advanceOnboardingStep(userId, TEACHING_NEXT_STEP, tx);
  });
  logger.info("completeTeaching: done", { userId, onboardingStep: step });
  return step;
}

const incomplete = (items: OnboardingIncompleteItem[]) =>
  new AppError("Some required sections are not complete yet", 400, items, API_ERROR_CODE.ONBOARDING_INCOMPLETE);
