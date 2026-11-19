import { NotFoundError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// Same answer for "doesn't exist" and "belongs to another trainer" - never reveals which.
export const achievementNotFound = () => new NotFoundError("This achievement was not found", API_ERROR_CODE.NOT_FOUND);
