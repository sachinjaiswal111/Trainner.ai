import argon2 from "argon2";
import { usersRepository } from "@trainerr/dal";
import { UnauthorizedError } from "@trainerr/http";
import { API_ERROR_CODE, type UserPasswordLoginDto, type UserSessionInfo } from "@trainerr/types";
import { logger } from "../../../../logger";
import { getUserRole, toUserSessionInfo } from "../../utils/user-account";

// One answer for unknown number, no password set and wrong password, so the
// response never says which one happened.
const invalidCredentials = () =>
  new UnauthorizedError("Wrong WhatsApp number or password", API_ERROR_CODE.INVALID_CREDENTIALS);

// A real argon2id hash to verify against when there is no account/password:
// every failure then costs one argon2 verify, so response time doesn't reveal
// whether the number is registered. Built once, lazily.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= argon2.hash("timing-equalizer-not-a-password", { type: argon2.argon2id }));

// WhatsApp number + password -> session. No attempt limit yet (rate limiting
// is a planned follow-up).
export async function loginWithPassword({ whatsappNumber, password }: UserPasswordLoginDto): Promise<UserSessionInfo> {
  logger.info("loginWithPassword: start");

  const user = await usersRepository.findUserAuthByWhatsappNumber(whatsappNumber);
  const role = user ? getUserRole(user) : null;

  if (!user || !role || !user.password) {
    await argon2.verify(await getDummyHash(), password);
    throw invalidCredentials();
  }

  if (!(await argon2.verify(user.password, password))) {
    logger.warn("loginWithPassword: wrong password", { userId: user.id });
    throw invalidCredentials();
  }

  const session = toUserSessionInfo(user, role);
  logger.info("loginWithPassword: success", { userId: user.id, role });
  return session;
}
