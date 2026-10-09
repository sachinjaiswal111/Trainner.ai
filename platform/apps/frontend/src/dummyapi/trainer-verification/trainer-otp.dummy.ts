import {
  API_ERROR_CODE,
  type RequestTrainerOtpDto,
  type TrainerOtpCooldownDetail,
  type TrainerOtpRequested,
  type VerifyTrainerOtpDto,
} from "@trainerr/types";
import { USER_ROLE } from "@trainerr/permissions";
import { dummyError, dummyRespond } from "../dummy-client";
import { DUMMY_OTP, createUser, findUserByWhatsapp, openSession } from "../dummy-db";

// DUMMY trainer WhatsApp OTP = trainer sign-in (onboarding step 1).
// Names/signatures = what `api/trainer-verification/*.api.ts` export; see need.api.ts.

const RESEND_COOLDOWN_SECONDS = 30;
const lastSentAt = new Map<string, number>(); // whatsappNumber -> ms

// POST /trainer-verification/otp/request { whatsappNumber }
export async function requestTrainerOtp({ whatsappNumber }: RequestTrainerOtpDto) {
  const waitMs = (lastSentAt.get(whatsappNumber) ?? 0) + RESEND_COOLDOWN_SECONDS * 1000 - Date.now();
  if (waitMs > 0) {
    const detail: TrainerOtpCooldownDetail = { retryAfterSeconds: Math.ceil(waitMs / 1000) };
    throw dummyError(429, "Please wait before requesting a new code", API_ERROR_CODE.OTP_RESEND_COOLDOWN, [detail]);
  }
  lastSentAt.set(whatsappNumber, Date.now());
  return dummyRespond<TrainerOtpRequested>(
    { expiresInSeconds: 300, resendAvailableInSeconds: RESEND_COOLDOWN_SECONDS },
    `Code sent (dummy - use ${DUMMY_OTP})`,
  );
}

// POST /trainer-verification/otp/verify { whatsappNumber, otp } -> Me (role TRAINER) + sets the session cookie.
// Known number -> signs that trainer in (resume); new number -> creates the USER row
// (the trainers row comes with the first step 2 save).
export async function verifyTrainerOtp({ whatsappNumber, otp }: VerifyTrainerOtpDto) {
  if (otp !== DUMMY_OTP) throw dummyError(400, `Wrong code (dummy code is ${DUMMY_OTP})`, API_ERROR_CODE.OTP_INVALID);
  const existing = findUserByWhatsapp(whatsappNumber);
  // One role per account: a buyer's number can't also become a trainer.
  if (existing && existing.role !== USER_ROLE.TRAINER) {
    throw dummyError(409, "This number already has an account. Log in instead.");
  }
  const trainer =
    existing ??
    createUser({
      role: USER_ROLE.TRAINER,
      name: null,
      email: null,
      whatsappNumber,
    });
  return dummyRespond(openSession(trainer), "WhatsApp verified");
}
