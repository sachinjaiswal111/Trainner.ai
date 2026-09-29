import jwt from "jsonwebtoken";
import { env } from "../../../config/env.config";

// Proof that a WhatsApp number passed OTP verification (onboarding step 1).
// NOT a session and NOT an admin token: own secret, own purpose claim, no
// user/admin ids. The next onboarding step's API calls verifyTrainerVerificationToken.
const TOKEN_PURPOSE = "trainer_whatsapp_verified";

interface TrainerVerificationPayload { whatsappNumber: string; purpose: typeof TOKEN_PURPOSE }

export function issueTrainerVerificationToken(whatsappNumber: string): string {
  return jwt.sign({ whatsappNumber, purpose: TOKEN_PURPOSE } satisfies TrainerVerificationPayload, env.TRAINER_VERIFICATION_SECRET, {
    algorithm: "HS256",
    expiresIn: env.TRAINER_VERIFICATION_TOKEN_TTL_SECONDS,
  });
}

// Throws on a bad signature, expiry, or wrong purpose. Returns the verified number.
export function verifyTrainerVerificationToken(token: string): string {
  const { whatsappNumber, purpose } = jwt.verify(token, env.TRAINER_VERIFICATION_SECRET, {
    algorithms: ["HS256"],
  }) as TrainerVerificationPayload;
  if (purpose !== TOKEN_PURPOSE || typeof whatsappNumber !== "string") {
    throw new Error("Malformed trainer verification token");
  }
  return whatsappNumber;
}
