import { adminsRepository } from "@trainerr/dal";
import { UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE, type LoginDto } from "@trainerr/types";
import { logger } from "../../../logger";
import { verifyPassword } from "./auth.password.service";
import { buildSession, type IssuedSession } from "./auth.session.service";

export async function login({ phone, password }: LoginDto): Promise<IssuedSession> {
  logger.info("login: start");
  const admin = await adminsRepository.findAdminAuthByPhone(phone);

  if (admin && admin.passwordHash === null) {
    // First login: the admin must set a password via WhatsApp OTP.
    throw new UnauthorizedError("No password set yet - verify your phone to set one", API_ERROR_CODE.AUTH_PASSWORD_NOT_SET);
  }

  // Runs even when admin is undefined (dummy hash) - constant-ish timing.
  const ok = await verifyPassword(password, admin?.passwordHash ?? null);
  if (!admin || !ok) {
    logger.warn("login: invalid credentials");
    throw new UnauthorizedError("Invalid phone number or password", API_ERROR_CODE.AUTH_INVALID_CREDENTIALS);
  }

  logger.info("login: success", { adminId: admin.adminId });
  return buildSession(admin);
}
