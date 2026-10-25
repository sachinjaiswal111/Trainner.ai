import { ConflictError } from "@trainerr/http";
import { API_ERROR_CODE } from "@trainerr/types";

// Same answer whether the email or the number matched, so the client doesn't
// learn which one is taken.
export const alreadyRegistered = () =>
  new ConflictError("This email or WhatsApp number is already registered - please log in", API_ERROR_CODE.ALREADY_REGISTERED);
