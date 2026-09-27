import { createHash, createHmac, createSign, createVerify, randomInt, timingSafeEqual } from "node:crypto";

export function signData(data: string, privateKeyPem: string): string {
  const signer = createSign("RSA-SHA256");
  signer.update(data);
  signer.end();
  return signer.sign(privateKeyPem, "base64");
}

export function verifySignature(data: string, signature: string, publicKeyPem: string): boolean {
  const verifier = createVerify("RSA-SHA256");
  verifier.update(data);
  verifier.end();
  return verifier.verify(publicKeyPem, signature, "base64");
}

export function hmacSha256Hex(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

// Numeric one-time code. randomInt, never Math.random - this is a credential.
export function generateNumericCode(digits = 6): string {
  const min = 10 ** (digits - 1);
  return String(randomInt(min, min * 10));
}

// Constant-time comparison for secrets/tokens. Both sides are hashed first so
// timingSafeEqual never throws on a length mismatch and leaks nothing about length.
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
