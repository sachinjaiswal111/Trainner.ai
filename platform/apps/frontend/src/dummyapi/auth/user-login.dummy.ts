import {
  API_ERROR_CODE,
  type RequestUserOtpDto,
  type UserOtpLoginDto,
  type UserOtpRequested,
  type UserPasswordLoginDto,
} from "@trainerr/types";
import { dummyError, dummyRespond } from "../dummy-client";
import { DUMMY_OTP, findUserByWhatsapp, openSession, passwords } from "../dummy-db";

// DUMMY buyer + trainer login (WhatsApp number + password, or + WhatsApp OTP).
// Every failure is generic - never says whether the number has an account.
// Endpoints + contracts: need.api.ts.

const RESEND_COOLDOWN_SECONDS = 30;
const lastSentAt = new Map<string, number>(); // whatsappNumber -> ms

// POST /auth/user/password-login { whatsappNumber, password } -> Me + session cookie
export async function passwordLogin({ whatsappNumber, password }: UserPasswordLoginDto) {
  const user = findUserByWhatsapp(whatsappNumber);
  if (!user || passwords.get(String(user.userId)) !== password) {
    throw dummyError(401, "Wrong WhatsApp number or password", API_ERROR_CODE.INVALID_CREDENTIALS);
  }
  return dummyRespond(openSession(user), "Signed in");
}

// POST /auth/user/otp/request { whatsappNumber } - same answer for unknown numbers
// (the real backend just sends nothing).
export async function requestUserOtp({ whatsappNumber }: RequestUserOtpDto) {
  const waitMs = (lastSentAt.get(whatsappNumber) ?? 0) + RESEND_COOLDOWN_SECONDS * 1000 - Date.now();
  if (waitMs > 0) {
    throw dummyError(429, "Please wait before requesting a new code", API_ERROR_CODE.OTP_RESEND_COOLDOWN, [
      { retryAfterSeconds: Math.ceil(waitMs / 1000) },
    ]);
  }
  lastSentAt.set(whatsappNumber, Date.now());
  return dummyRespond<UserOtpRequested>(
    { expiresInSeconds: 300, resendAvailableInSeconds: RESEND_COOLDOWN_SECONDS },
    `If this number has an account, a code was sent on WhatsApp (dummy - use ${DUMMY_OTP})`,
  );
}

// POST /auth/user/otp-login { whatsappNumber, otp } -> Me + session cookie
export async function otpLogin({ whatsappNumber, otp }: UserOtpLoginDto) {
  const user = findUserByWhatsapp(whatsappNumber);
  if (!user || otp !== DUMMY_OTP) throw dummyError(400, "Wrong number or code", API_ERROR_CODE.OTP_INVALID);
  return dummyRespond(openSession(user), "Signed in");
}
