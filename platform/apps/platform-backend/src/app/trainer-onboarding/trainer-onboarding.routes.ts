import { Router } from "express";
import { resumeUploadRouter } from "./resume-upload/resume-upload.routes";

// Trainer onboarding steps. One sub-folder per step/flow (resume-upload now).
export const trainerOnboardingRouter: Router = Router();

trainerOnboardingRouter.use("/resume-upload", resumeUploadRouter);
