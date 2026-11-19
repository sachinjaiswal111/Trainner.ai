import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyProofSignature } from "../../../../middlewares/verify-proof-signature.middleware";
import { proofUploader } from "../../../../utils/storage/uploader";
import { trainingExperienceCreateController } from "./controllers/training-experience.create.controller";
import { trainingExperienceDeleteController } from "./controllers/training-experience.delete.controller";
import { trainingExperienceListController } from "./controllers/training-experience.list.controller";
import { trainingExperienceUpdateController } from "./controllers/training-experience.update.controller";
import { trainingStatsGetController } from "./controllers/training-stats.get.controller";
import { trainingStatsSaveController } from "./controllers/training-stats.save.controller";
import { saveTrainingStatsDto, trainingExperienceIdParamDto } from "./training-experience.dto";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to change entries.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// Same write pipeline as work experience: step check + :id check BEFORE multer (nothing
// written to disk for a bad request), then the proof file, then its magic-bytes check; the
// controller validates the text fields inside the try/finally that deletes the temp file.
// /stats is registered BEFORE /:id so "stats" is never read as an id.
export const trainingExperiencesRouter: Router = Router();

const writeGuard = requireOnboardingStep(PROFILE_DETAILS_STEP);
const idParam = validate(trainingExperienceIdParamDto, "params");

trainingExperiencesRouter.get("/stats", trainingStatsGetController);
trainingExperiencesRouter.put("/stats", writeGuard, validate(saveTrainingStatsDto), trainingStatsSaveController);

trainingExperiencesRouter.get("/", trainingExperienceListController);
trainingExperiencesRouter.post("/", writeGuard, proofUploader, verifyProofSignature, trainingExperienceCreateController);
trainingExperiencesRouter.put("/:id", writeGuard, idParam, proofUploader, verifyProofSignature, trainingExperienceUpdateController);
trainingExperiencesRouter.delete("/:id", writeGuard, idParam, trainingExperienceDeleteController);
