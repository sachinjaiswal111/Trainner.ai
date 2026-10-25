import jwt from "jsonwebtoken";
import { env } from "../../../config/env.config";

// Proof that a WhatsApp number passed OTP verification (onboarding step 1).
// NOT a session and NOT an admin token: own secret (HS256, never the admin
// RS256 key), own purpose claim, no adminId/role. The next onboarding step's
// API calls verifyTrainerVerificationToken.
const TOKEN_PURPOSE = "trainer_whatsapp_verified";

export interface TrainerVerificationClaims {
  whatsappNumber: string;
  // users.id of the trainer already registered with this WhatsApp number, or
  // null when there is none yet (records are only created by later steps).
  user: number | null;
  // users.onboarding_step === ONBOARDING_COMPLETED_STEP (8). Always false when user is null.
  isOnboarded: boolean;
}

interface TrainerVerificationPayload extends TrainerVerificationClaims {
  purpose: typeof TOKEN_PURPOSE;
}

export function issueTrainerVerificationToken(claims: TrainerVerificationClaims): string {
  const payload: TrainerVerificationPayload = {
    whatsappNumber: claims.whatsappNumber,
    user: claims.user,
    isOnboarded: claims.isOnboarded,
    purpose: TOKEN_PURPOSE,
  };
  return jwt.sign(payload, env.TRAINER_VERIFICATION_SECRET, {
    algorithm: "HS256",
    expiresIn: env.TRAINER_VERIFICATION_TOKEN_TTL_SECONDS,
  });
}

// Throws on a bad signature, expiry, wrong purpose or malformed claims.
export function verifyTrainerVerificationToken(token: string): TrainerVerificationClaims {
  const { whatsappNumber, user, isOnboarded, purpose } = jwt.verify(token, env.TRAINER_VERIFICATION_SECRET, {
    algorithms: ["HS256"],
  }) as TrainerVerificationPayload;
  if (
    purpose !== TOKEN_PURPOSE ||
    typeof whatsappNumber !== "string" ||
    !(user === null || (Number.isInteger(user) && user > 0)) ||
    typeof isOnboarded !== "boolean" ||
    (user === null && isOnboarded)
  ) {
    throw new Error("Malformed trainer verification token");
  }
  return { whatsappNumber, user, isOnboarded };
}
