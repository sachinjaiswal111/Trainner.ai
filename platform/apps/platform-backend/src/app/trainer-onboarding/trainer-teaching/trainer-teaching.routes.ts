import { Router } from "express";
import { validate } from "@trainerr/http";
import { USER_ROLE } from "@trainerr/permissions";
import { authenticateUser } from "../../../middlewares/authenticate-user.middleware";
import { requireOnboardingStep } from "../../../middlewares/require-onboarding-step.middleware";
import { requireUserRole } from "../../../middlewares/require-user-role.middleware";
import {
  saveSignatureSpecializationDto,
  saveTeachingAudiencesDto,
  saveTeachingLanguagesDto,
  saveTeachingSkillsDto,
  saveTeachingStreamsDto,
  saveTeachingTrainingKindsDto,
} from "./trainer-teaching.dto";
import { teachingCompleteController } from "./controllers/teaching.complete.controller";
import { teachingGetController } from "./controllers/teaching.get.controller";
import { teachingAudiencesSaveController } from "./controllers/teaching-audiences.save.controller";
import { teachingLanguagesSaveController } from "./controllers/teaching-languages.save.controller";
import { teachingSignatureSaveController } from "./controllers/teaching-signature.save.controller";
import { teachingSkillsSaveController } from "./controllers/teaching-skills.save.controller";
import { teachingStreamsSaveController } from "./controllers/teaching-streams.save.controller";
import { teachingTrainingKindsSaveController } from "./controllers/teaching-training-kinds.save.controller";

// Onboarding step 4 (Teaching). Reading AND writing need the trainer to have reached step 4 (writes
// from pages 5-7 later too). Every section is its own PUT (replace) - the page saves per section.
const TEACHING_STEP = 4;

export const trainerTeachingRouter: Router = Router();

trainerTeachingRouter.use(authenticateUser, requireUserRole(USER_ROLE.TRAINER), requireOnboardingStep(TEACHING_STEP));

trainerTeachingRouter.get("/", teachingGetController);
trainerTeachingRouter.post("/complete", teachingCompleteController);
trainerTeachingRouter.put("/skills", validate(saveTeachingSkillsDto), teachingSkillsSaveController);
trainerTeachingRouter.put("/audiences", validate(saveTeachingAudiencesDto), teachingAudiencesSaveController);
trainerTeachingRouter.put("/languages", validate(saveTeachingLanguagesDto), teachingLanguagesSaveController);
trainerTeachingRouter.put("/training-kinds", validate(saveTeachingTrainingKindsDto), teachingTrainingKindsSaveController);
trainerTeachingRouter.put("/streams", validate(saveTeachingStreamsDto), teachingStreamsSaveController);
trainerTeachingRouter.put("/signature-specialization", validate(saveSignatureSpecializationDto), teachingSignatureSaveController);
