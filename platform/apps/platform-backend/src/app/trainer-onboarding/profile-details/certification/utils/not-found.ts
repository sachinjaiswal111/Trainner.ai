import { NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// Same answer for "doesn't exist" and "belongs to another trainer" - never reveals which.
export const certificationNotFound = () => new NotFoundError("This certification was not found", API_ERROR_CODE.NOT_FOUND);
