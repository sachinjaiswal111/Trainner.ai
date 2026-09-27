import { generateKeyPairSync } from "node:crypto";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
// .env stores PEMs on ONE line with literal "\n" escapes (see env.config.ts).
console.log(`JWT_ACCESS_PRIVATE_KEY="${privateKey.replace(/\n/g, "\\n")}"`);
console.log(`JWT_ACCESS_PUBLIC_KEY="${publicKey.replace(/\n/g, "\\n")}"`);
