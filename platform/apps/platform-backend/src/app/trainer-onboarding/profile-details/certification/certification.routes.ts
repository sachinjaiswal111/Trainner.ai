import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyProofSignature } from "../../../../middlewares/verify-proof-signature.middleware";
import { proofUploader } from "../../../../utils/storage/uploader";
import { certificationIdParamDto } from "./certification.dto";
import { certificationCreateController } from "./controllers/certification.create.controller";
import { certificationDeleteController } from "./controllers/certification.delete.controller";
import { certificationListController } from "./controllers/certification.list.controller";
import { certificationUpdateController } from "./controllers/certification.update.controller";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to change entries.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// Same write pipeline as work experience: step check + :id check BEFORE multer, then the
// OPTIONAL certificate file (`proof` field), then its magic-bytes check; the controller
// validates the text fields inside the try/finally that deletes the temp file.
export const certificationsRouter: Router = Router();

const writeGuard = requireOnboardingStep(PROFILE_DETAILS_STEP);
const idParam = validate(certificationIdParamDto, "params");

certificationsRouter.get("/", certificationListController);
certificationsRouter.post("/", writeGuard, proofUploader, verifyProofSignature, certificationCreateController);
certificationsRouter.put("/:id", writeGuard, idParam, proofUploader, verifyProofSignature, certificationUpdateController);
certificationsRouter.delete("/:id", writeGuard, idParam, certificationDeleteController);
