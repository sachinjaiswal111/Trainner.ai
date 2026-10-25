import argon2 from "argon2";
import { USERS_CONSTRAINTS, usersRepository } from "@trainerr/dal";
import { ACCOUNT_STATUS, OTP_PURPOSE } from "@trainerr/enums";
import { getUniqueViolationConstraint } from "@trainerr/http";
import { USER_ROLE } from "@trainerr/permissions";
import type { UserSessionInfo, RegisterVerifyDto } from "@trainerr/types";
import { logger } from "../../../../logger";
import { verifyOtp } from "../../../../otp";
import { alreadyRegistered } from "../../utils/already-registered";

// Onboarding step a registered TRAINER continues at (step 1 = this registration).
const STEP_AFTER_REGISTER = 2;

// Either unique key taken = an account exists.
const REGISTERED_CONSTRAINTS: string[] = [USERS_CONSTRAINTS.UQ_EMAIL.key, USERS_CONSTRAINTS.UQ_WHATSAPP_NUMBER.key];

// Registration step 2: the code proves the WhatsApp number -> create the user.
// Returns the created user; the controller turns it into the session cookie.
export async function verifyRegistration({ whatsappNumber, email, password, role, code }: RegisterVerifyDto): Promise<UserSessionInfo> {
  logger.info("verifyRegistration: start");

  // Throws OTP_INVALID / OTP_EXPIRED / OTP_TOO_MANY_ATTEMPTS; consumes the code on success.
  await verifyOtp({ recipient: whatsappNumber, purpose: OTP_PURPOSE.REGISTER, code });

  // argon2id = memory-hard, the OWASP-recommended password hash (salt is generated and embedded).
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const isTrainer = role === USER_ROLE.TRAINER;

  let userId: number;
  let onboardingStep: number;
  try {
    const user = await usersRepository.insertUser({
      email,
      whatsappNumber,
      password: passwordHash,
      isTrainer,
      isBuyer: !isTrainer,
      trainerAccountStatus: isTrainer ? ACCOUNT_STATUS.ACTIVE : null,
      buyerAccountStatus: isTrainer ? null : ACCOUNT_STATUS.ACTIVE,
      // The OTP just proved possession of this number.
      phoneVerifiedAt: new Date(),
      // Trainers: registering IS onboarding step 1 (FE onboarding-steps.ts), so they
      // continue at step 2 (user decision). Buyers keep the column default (1).
      ...(isTrainer ? { onboardingStep: STEP_AFTER_REGISTER } : {}),
    });
    ({ id: userId, onboardingStep } = user);
  } catch (err) {
    // Lost a race (or registered between request-otp and verify). The code is
    // already used - the user logs in instead.
    const constraint = getUniqueViolationConstraint(err);
    if (constraint && REGISTERED_CONSTRAINTS.includes(constraint)) throw alreadyRegistered();
    throw err;
  }

  logger.info("verifyRegistration: user created", { userId, role });
  return { userId, email, whatsappNumber, role, onboardingStep };
}
