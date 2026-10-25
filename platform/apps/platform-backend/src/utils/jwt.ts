import jwt from "jsonwebtoken";
import { env } from "../config/env.config";

// Generic RS256 JWT helpers on the access-token key pair. RS256 so any service
// can verify a token with only the PUBLIC key. Callers own their payload shape
// and validate claims after verifyJwt - this layer only checks signature + expiry.

export function signJwt<T extends object>(payload: T, expiresInSeconds: number): string {
  return jwt.sign(payload, env.JWT_ACCESS_PRIVATE_KEY, { algorithm: "RS256", expiresIn: expiresInSeconds });
}

// Throws on a bad signature, expiry or another algorithm (pinned to RS256, so
// an "alg: none" / HS256-with-public-key token is rejected).
export function verifyJwt(token: string): jwt.JwtPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_PUBLIC_KEY, { algorithms: ["RS256"] });
  if (typeof decoded === "string") throw new Error("Unexpected string JWT payload");
  return decoded;
}
