import type { ImageKind } from "@trainerr/file-upload";
import type { AccessTokenPayload, UserMe } from "@trainerr/types";
import type { ProofKind } from "../middlewares/verify-proof-signature.middleware";

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload; // set by authenticate() (admin)
      userSession?: UserMe; // set by authenticateUser() (trainer/buyer)
      imageKind?: ImageKind; // set by verifyImageSignature() when an image was uploaded
      proofKind?: ProofKind; // set by verifyProofSignature() when a proof file was uploaded
    }
  }
}
export {};
