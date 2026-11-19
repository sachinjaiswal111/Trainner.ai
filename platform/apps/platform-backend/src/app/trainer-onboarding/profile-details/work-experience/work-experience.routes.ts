import { Router } from "express";
import { validate } from "@trainerr/http";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyProofSignature } from "../../../../middlewares/verify-proof-signature.middleware";
import { proofUploader } from "../../../../utils/storage/uploader";
import { workExperienceCreateController } from "./controllers/work-experience.create.controller";
import { workExperienceDeleteController } from "./controllers/work-experience.delete.controller";
import { workExperienceListController } from "./controllers/work-experience.list.controller";
import { workExperienceUpdateController } from "./controllers/work-experience.update.controller";
import { workExperienceIdParamDto } from "./work-experience.dto";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to change entries.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// Writes: step check + :id check BEFORE multer (nothing written to disk for a bad request),
// then the proof file, then its magic-bytes check (a fake file is deleted + 400 before the
// controller). The text fields only exist once multer parsed the body, so the controller
// validates them - inside the try/finally that always deletes the temp file.
export const workExperiencesRouter: Router = Router();

const writeGuard = requireOnboardingStep(PROFILE_DETAILS_STEP);
const idParam = validate(workExperienceIdParamDto, "params");

workExperiencesRouter.get("/", workExperienceListController);
workExperiencesRouter.post("/", writeGuard, proofUploader, verifyProofSignature, workExperienceCreateController);
workExperiencesRouter.put("/:id", writeGuard, idParam, proofUploader, verifyProofSignature, workExperienceUpdateController);
workExperiencesRouter.delete("/:id", writeGuard, idParam, workExperienceDeleteController);
