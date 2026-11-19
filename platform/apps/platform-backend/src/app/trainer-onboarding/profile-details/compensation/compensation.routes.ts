import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { saveCompensationDto } from "./compensation.dto";
import { compensationGetController } from "./controllers/compensation.get.controller";
import { compensationSaveController } from "./controllers/compensation.save.controller";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to save.
const PROFILE_DETAILS_STEP = 3;

// "Your usual fee" - PRIVATE: only the signed-in trainer's own row is ever read or written.
// Auth + TRAINER role are applied by the parent profile-details router.
export const compensationRouter: Router = Router();

compensationRouter.get("/", compensationGetController);
compensationRouter.put("/", requireOnboardingStep(PROFILE_DETAILS_STEP), validate(saveCompensationDto), compensationSaveController);
