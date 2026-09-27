import bcrypt from "bcryptjs";

// users.password is a bcrypt hash (schema.js). bcryptjs produces standard
// $2b$ hashes with no native build step.
const BCRYPT_COST = 12;

// Compared against when the phone matches no admin, so a miss costs the same
// time as a hit and response timing can't enumerate admin phone numbers.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser-not-a-real-password", BCRYPT_COST);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(password, hash ?? DUMMY_HASH).then((ok) => ok && hash !== null);
}
