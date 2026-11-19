import { Router } from "express";
import { requireOnboardingStep } from "../../../../middlewares/require-onboarding-step.middleware";
import { verifyImageSignature } from "../../../../middlewares/verify-image-signature.middleware";
import { profilePhotoUploader } from "../../../../utils/storage/uploader";
import { basicInformationGetController } from "./controllers/basic-information.get.controller";
import { basicInformationSaveController } from "./controllers/basic-information.save.controller";

// Onboarding step 3 (Profile details) - the step a trainer must have reached to save.
const PROFILE_DETAILS_STEP = 3;

// Auth + TRAINER role are applied by the parent profile-details router.
// PUT order matters: step check BEFORE multer (nothing written to disk for a trainer
// who isn't there yet), then the optional photo, then its magic-bytes check (a fake
// image is deleted + 400 before the controller). The text fields only exist once
// multer parsed the body, so the controller validates them - inside the try/finally
// that always deletes the temp file.
export const basicInformationRouter: Router = Router();

basicInformationRouter.get("/", basicInformationGetController);
basicInformationRouter.put(
  "/",
  requireOnboardingStep(PROFILE_DETAILS_STEP),
  profilePhotoUploader,
  verifyImageSignature,
  basicInformationSaveController,
);
