import { adminsRepository } from "@trainerr/dal";
import { UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE, type AdminMe } from "@trainerr/types";
import { serializeAdminMe } from "../utils/serialize-admin";

export async function getMe(userId: number): Promise<AdminMe> {
  const admin = await adminsRepository.findAdminAuthByUserId(userId);
  // The token outlived the admin row.
  if (!admin) throw new UnauthorizedError("Account no longer exists", API_ERROR_CODE.AUTH_TOKEN_INVALID);
  return serializeAdminMe(admin);
}
