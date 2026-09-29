import { Router } from "express";
import { validate } from "@trainerr/http";
import { requestTrainerOtpDto } from "./dto/request-trainer-otp.dto";
import { verifyTrainerOtpDto } from "./dto/verify-trainer-otp.dto";
import { requestTrainerOtpController } from "./controllers/trainer-verification.request-otp.controller";
import { verifyTrainerOtpController } from "./controllers/trainer-verification.verify-otp.controller";

// Trainer onboarding step 1 (WhatsApp verification). Unauthenticated and
// fully separate from /auth (admin).
export const trainerVerificationRouter: Router = Router();

trainerVerificationRouter.post("/otp/request", validate(requestTrainerOtpDto), requestTrainerOtpController);
trainerVerificationRouter.post("/otp/verify", validate(verifyTrainerOtpDto), verifyTrainerOtpController);
