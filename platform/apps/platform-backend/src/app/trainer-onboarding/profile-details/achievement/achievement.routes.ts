import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyProofSignature } from "../../../../middlewares/verify-proof-signature.middleware";
import { proofUploader } from "../../../../utils/storage/uploader";
import { achievementIdParamDto } from "./achievement.dto";
import { achievementCreateController } from "./controllers/achievement.create.controller";
import { achievementDeleteController } from "./controllers/achievement.delete.controller";
import { achievementListController } from "./controllers/achievement.list.controller";
import { achievementUpdateController } from "./controllers/achievement.update.controller";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to change entries.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// Same write pipeline as work experience: step check + :id check BEFORE multer, then the
// OPTIONAL proof file, then its magic-bytes check; the controller validates the text fields
// inside the try/finally that deletes the temp file.
export const achievementsRouter: Router = Router();

const writeGuard = requireOnboardingStep(PROFILE_DETAILS_STEP);
const idParam = validate(achievementIdParamDto, "params");

achievementsRouter.get("/", achievementListController);
achievementsRouter.post("/", writeGuard, proofUploader, verifyProofSignature, achievementCreateController);
achievementsRouter.put("/:id", writeGuard, idParam, proofUploader, verifyProofSignature, achievementUpdateController);
achievementsRouter.delete("/:id", writeGuard, idParam, achievementDeleteController);
