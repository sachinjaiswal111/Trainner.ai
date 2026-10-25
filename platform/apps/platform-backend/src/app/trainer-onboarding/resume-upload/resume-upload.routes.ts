import { Router } from "express";
import { USER_ROLE } from "@trainerr/permissions";
import { authenticateUser } from "../../../middlewares/authenticate-user.middleware";
import { requireUserRole } from "../../../middlewares/require-user-role.middleware";
import { resumeUploader } from "../../../utils/storage/uploader";
import { resumeDetailsController } from "./controllers/resume-details.controller";
import { resumeUploadController } from "./controllers/resume-upload.controller";

// Both routes: signed-in TRAINER only (cookie session).
// POST order matters: auth + role BEFORE multer, so nothing is written to disk
// for anonymous or non-trainer requests. The text fields (linkedinUrl) only
// exist once multer parsed the body, so the controller validates them - inside
// the try/finally that always deletes the temp file (a validate() middleware
// here would leave the file behind on a 400).
export const resumeUploadRouter: Router = Router();

const trainerOnly = [authenticateUser, requireUserRole(USER_ROLE.TRAINER)];

resumeUploadRouter.get("/", ...trainerOnly, resumeDetailsController);
resumeUploadRouter.post("/", ...trainerOnly, resumeUploader, resumeUploadController);
