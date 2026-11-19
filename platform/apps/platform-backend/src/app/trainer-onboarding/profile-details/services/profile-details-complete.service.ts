import { educationsRepository, trainersRepository, usersRepository, withTransaction, workExperiencesRepository, type DbClient } from "@trainerr/dal";
import { AppError } from "@trainerr/http";
import { API_ERROR_CODE, PROFILE_DETAILS_NEXT_STEP, type OnboardingIncompleteItem } from "@trainerr/types";
import { logger } from "../../../../logger";

// What is still missing for step 3 - every required section, not just the first.
// Basic information = the fields its form requires (first name, last name, city, headline 10+).
async function missingSections(userId: number, tx: DbClient): Promise<OnboardingIncompleteItem[]> {
  const missing: OnboardingIncompleteItem[] = [];
  const basic = await trainersRepository.findBasicInfo(userId, tx);
  if (!basic.firstName || !basic.lastName || !basic.city || !basic.headline || basic.headline.trim().length < 10) {
    missing.push({ section: "basic-information", message: "Fill in and save your basic information" });
  }
  if ((await workExperiencesRepository.countForTrainer(userId, tx)) === 0) {
    missing.push({ section: "work-experience", message: "Add at least one work experience (a teaching role counts)" });
  }
  if ((await educationsRepository.countForTrainer(userId, tx)) === 0) {
    missing.push({ section: "education", message: "Add your highest degree" });
  }
  return missing;
}

// "Continue" on step 3. ONE transaction: the trainers row is LOCKED (no parallel edit can slip
// between the checks and the step change), the required sections are checked, and only when all
// are there users.onboarding_step moves to 4 (GREATEST - never back). Returns the new step; the
// CONTROLLER re-issues the session cookie with it.
export async function completeProfileDetails(userId: number): Promise<number> {
  const step = await withTransaction(async (tx) => {
    if (!(await trainersRepository.lockExistingTrainer(userId, tx))) {
      throw incomplete([{ section: "resume", message: "Upload your resume first" }]);
    }
    const missing = await missingSections(userId, tx);
    if (missing.length > 0) throw incomplete(missing);
    return usersRepository.advanceOnboardingStep(userId, PROFILE_DETAILS_NEXT_STEP, tx);
  });
  logger.info("completeProfileDetails: done", { userId, onboardingStep: step });
  return step;
}

const incomplete = (items: OnboardingIncompleteItem[]) =>
  new AppError("Some required sections are not complete yet", 400, items, API_ERROR_CODE.ONBOARDING_INCOMPLETE);
