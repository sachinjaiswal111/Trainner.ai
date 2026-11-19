import { Router } from "express";
import { profileDetailsRouter } from "./profile-details/profile-details.routes";
import { resumeUploadRouter } from "./resume-upload/resume-upload.routes";
import { trainerTeachingRouter } from "./trainer-teaching/trainer-teaching.routes";

// Trainer onboarding steps. One sub-folder per step/flow.
export const trainerOnboardingRouter: Router = Router();

trainerOnboardingRouter.use("/resume-upload", resumeUploadRouter); // step 2
trainerOnboardingRouter.use("/profile-details", profileDetailsRouter); // step 3
trainerOnboardingRouter.use("/trainer-teaching", trainerTeachingRouter); // step 4
