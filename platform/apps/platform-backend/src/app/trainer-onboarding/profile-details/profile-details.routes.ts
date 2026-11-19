import { Router } from "express";
import { validate } from "@trainerr/http";
import { USER_ROLE } from "@trainerr/permissions";
import { requireOnboardingStep } from "../../../middlewares/require-onboarding-step.middleware";
import { authenticateUser } from "../../../middlewares/authenticate-user.middleware";
import { requireUserRole } from "../../../middlewares/require-user-role.middleware";
import { achievementsRouter } from "./achievement/achievement.routes";
import { basicInformationRouter } from "./basic-information/basic-information.routes";
import { profileDetailsCompleteController } from "./controllers/profile-details-complete.controller";
import { certificationsRouter } from "./certification/certification.routes";
import { compensationRouter } from "./compensation/compensation.routes";
import { citiesController } from "./controllers/cities.controller";
import { countriesController } from "./controllers/countries.controller";
import { countryStatesController } from "./controllers/country-states.controller";
import { degreeTypesController } from "./controllers/degree-types.controller";
import { deliveryModesController } from "./controllers/delivery-modes.controller";
import { employmentTypesController } from "./controllers/employment-types.controller";
import { lookupSearchController } from "./controllers/lookup-search.controller";
import { educationsRouter } from "./education/education.routes";
import { statesController } from "./controllers/states.controller";
import { countryIdParamDto, lookupSearchQueryDto, stateIdParamDto } from "./profile-details.dto";
import { trainingExperiencesRouter } from "./training-experience/training-experience.routes";
import { workExperiencesRouter } from "./work-experience/work-experience.routes";

// Onboarding step 3 "Profile details" - root router. Everything below is for a
// signed-in TRAINER (checked once here). One sub-router per section
// (basic-information, work-experiences, training-experiences, educations, certifications,
// achievements, compensation) +
// the shared lookups the sections' pickers use.
export const profileDetailsRouter: Router = Router();

profileDetailsRouter.use(authenticateUser, requireUserRole(USER_ROLE.TRAINER));

profileDetailsRouter.get("/countries", countriesController);
profileDetailsRouter.get("/countries/:countryId/states", validate(countryIdParamDto, "params"), countryStatesController);
profileDetailsRouter.get("/states", statesController);
profileDetailsRouter.get("/states/:stateId/cities", validate(stateIdParamDto, "params"), citiesController);
profileDetailsRouter.get("/employment-types", employmentTypesController);
profileDetailsRouter.get("/delivery-modes", deliveryModesController);
profileDetailsRouter.get("/degree-types", degreeTypesController);

// Free-text pickers: search approved + own pending names (?q=).
const searchQuery = validate(lookupSearchQueryDto, "query");
profileDetailsRouter.get("/institutions", searchQuery, lookupSearchController("institutions"));
profileDetailsRouter.get("/companies", searchQuery, lookupSearchController("companies"));
profileDetailsRouter.get("/fields-of-study", searchQuery, lookupSearchController("fields-of-study"));
profileDetailsRouter.get("/specializations", searchQuery, lookupSearchController("specializations"));
profileDetailsRouter.get("/certification-names", searchQuery, lookupSearchController("certification-names"));
profileDetailsRouter.get("/issuers", searchQuery, lookupSearchController("issuers"));
profileDetailsRouter.get("/skills", searchQuery, lookupSearchController("skills"));
// Step 4 pickers (teaching languages, kinds of training, streams).
profileDetailsRouter.get("/languages", searchQuery, lookupSearchController("languages"));
profileDetailsRouter.get("/training-kinds", searchQuery, lookupSearchController("training-kinds"));
profileDetailsRouter.get("/streams", searchQuery, lookupSearchController("streams"));

profileDetailsRouter.use("/basic-information", basicInformationRouter);
profileDetailsRouter.use("/work-experiences", workExperiencesRouter);
profileDetailsRouter.use("/training-experiences", trainingExperiencesRouter);
profileDetailsRouter.use("/educations", educationsRouter);
profileDetailsRouter.use("/certifications", certificationsRouter);
profileDetailsRouter.use("/achievements", achievementsRouter);
profileDetailsRouter.use("/compensation", compensationRouter);

// "Continue": checks the required sections, then moves the trainer to step 4 (+ new session cookie).
profileDetailsRouter.post("/complete", requireOnboardingStep(3), profileDetailsCompleteController);
