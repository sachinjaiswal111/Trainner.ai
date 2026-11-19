import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyProofSignature } from "../../../../middlewares/verify-proof-signature.middleware";
import { proofUploader } from "../../../../utils/storage/uploader";
import { educationCreateController } from "./controllers/education.create.controller";
import { educationDeleteController } from "./controllers/education.delete.controller";
import { educationListController } from "./controllers/education.list.controller";
import { educationMakeHighestController } from "./controllers/education.make-highest.controller";
import { educationUpdateController } from "./controllers/education.update.controller";
import { educationIdParamDto } from "./education.dto";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to change entries.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// Same write pipeline as work experience: step check + :id check BEFORE multer, then the
// certificate file, then its magic-bytes check; the controller validates the text fields
// inside the try/finally that deletes the temp file.
export const educationsRouter: Router = Router();

const writeGuard = requireOnboardingStep(PROFILE_DETAILS_STEP);
const idParam = validate(educationIdParamDto, "params");

educationsRouter.get("/", educationListController);
educationsRouter.post("/", writeGuard, proofUploader, verifyProofSignature, educationCreateController);
educationsRouter.put("/:id", writeGuard, idParam, proofUploader, verifyProofSignature, educationUpdateController);
educationsRouter.delete("/:id", writeGuard, idParam, educationDeleteController);
educationsRouter.post("/:id/highest", writeGuard, idParam, educationMakeHighestController);
