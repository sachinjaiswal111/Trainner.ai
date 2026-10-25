import type { AccessTokenPayload, UserMe } from "@trainerr/types";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload; // set by authenticate() (admin)
      userSession?: UserMe; // set by authenticateUser() (trainer/buyer)
    }
  }
}
export {};
