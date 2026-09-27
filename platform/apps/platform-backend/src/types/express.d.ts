import type { AccessTokenPayload } from "@trainerr/types";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload; // set by authenticate()
    }
  }
}
export {};
