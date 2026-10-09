import { API_ERROR_CODE, ONBOARDING_FIRST_STEP, type Me, type UploadedResume } from "@trainerr/types";
import { USER_ROLE } from "@trainerr/permissions";
import { dummyError, dummyTable } from "./dummy-client";

// DUMMY backend state shared by every dummy api, persisted in localStorage so a
// reload keeps you signed in (like the real session cookie). Mirrors the real model:
//  users    - every account; a trainer's row is created at onboarding step 1 (WhatsApp verified)
//  trainers - created by the FIRST onboarding step 2 save (trainers.user_id -> users), holds
//             current_onboarding_step + each later step's data
//  passwords - userId -> password (PLAINTEXT, dummy only - the real backend hashes it)
//  sessions - sessionId -> userId;  resume_uploads - object key -> file metadata

// Every dummy OTP (admin email + trainer/buyer WhatsApp) accepts only this code.
export const DUMMY_OTP = "123456";
// Password of the seeded buyer + finished trainer.
export const DUMMY_SEED_PASSWORD = "password123";

export type DummyUser = Omit<Me, "onboardingStep">;
export interface DummyTrainer {
  userId: number;
  currentOnboardingStep: number;
  // step 2
  resumeKey: string | null;
  resumeText: string | null;
  linkedinUrl: string | null;
}

export const users = dummyTable<DummyUser>("users.v2");
export const trainers = dummyTable<DummyTrainer>("trainers");
export const resumeUploads = dummyTable<UploadedResume>("resume-uploads");
export const passwords = dummyTable<string>("passwords");
const sessions = dummyTable<number>("sessions");

// Stand-in for the httpOnly session cookie the backend sets on sign-in.
const SESSION_COOKIE_KEY = "trainerr.dummyapi.session-cookie";

// Fixed accounts for testing each redirect (sign in as one with ?as=<key> in dev).
export const SEED_USERS = {
  admin: { userId: 1, role: USER_ROLE.SUPER_ADMIN, name: "Demo Admin", email: "admin@trainerr.ai", whatsappNumber: null },
  buyer: { userId: 2, role: USER_ROLE.BUYER, name: "Demo Buyer", email: "buyer@example.com", whatsappNumber: "+918888888888" },
  "trainer-done": { userId: 3, role: USER_ROLE.TRAINER, name: "Demo Trainer", email: "trainer@example.com", whatsappNumber: "+919999999999" },
} satisfies Record<string, DummyUser>;
export type SeedUserKey = keyof typeof SEED_USERS;

for (const seed of Object.values(SEED_USERS)) {
  if (!users.get(String(seed.userId))) users.put(String(seed.userId), seed);
}
for (const userId of [2, 3]) if (!passwords.get(String(userId))) passwords.put(String(userId), DUMMY_SEED_PASSWORD);
if (!trainers.get("3")) {
  trainers.put("3", { userId: 3, currentOnboardingStep: 8, resumeKey: null, resumeText: null, linkedinUrl: null });
}

export function createUser(row: Omit<DummyUser, "userId">): DummyUser {
  const userId = Math.max(0, ...users.all().map((u) => u.userId)) + 1;
  return users.put(String(userId), { ...row, userId });
}

// Buyer/trainer account by WhatsApp number (one role per account).
export function findUserByWhatsapp(whatsappNumber: string): DummyUser | undefined {
  return users.all().find((u) => (u.role === USER_ROLE.TRAINER || u.role === USER_ROLE.BUYER) && u.whatsappNumber === whatsappNumber);
}

export function updateUser(userId: number, patch: Partial<Omit<DummyUser, "userId">>): DummyUser {
  const user = users.get(String(userId));
  if (!user) throw dummyError(404, "Account not found");
  return users.put(String(userId), { ...user, ...patch });
}

// GET /auth/me shape. A trainer's step: trainers row -> its current step; no row yet
// (only step 1 done) -> 2 once the email is saved, else 1.
export function toMe(user: DummyUser): Me {
  if (user.role !== USER_ROLE.TRAINER) return { ...user, onboardingStep: null };
  const trainer = trainers.get(String(user.userId));
  const onboardingStep = trainer
    ? trainer.currentOnboardingStep
    : user.email
      ? ONBOARDING_FIRST_STEP + 1
      : ONBOARDING_FIRST_STEP;
  return { ...user, onboardingStep };
}

// Sign-in: the backend sets the httpOnly session cookie; the response is just Me.
export function openSession(user: DummyUser): Me {
  const sessionId = crypto.randomUUID();
  sessions.put(sessionId, user.userId);
  try {
    localStorage.setItem(SESSION_COOKIE_KEY, sessionId);
  } catch {
    // no storage: the session lasts until reload
  }
  return toMe(user);
}

// Logout: the backend clears the cookie (JS can't - it's httpOnly).
export function closeSession(): void {
  const sessionId = readSessionCookie();
  if (sessionId) sessions.remove(sessionId);
  try {
    localStorage.removeItem(SESSION_COOKIE_KEY);
  } catch {
    // ignore
  }
}

function readSessionCookie(): string | null {
  try {
    return localStorage.getItem(SESSION_COOKIE_KEY);
  } catch {
    return null;
  }
}

// The browser sends the session cookie with every request; the real API reads it.
export function requireCurrentUser(): Me {
  const sessionId = readSessionCookie();
  const userId = sessionId ? sessions.get(sessionId) : undefined;
  const user = userId === undefined ? undefined : users.get(String(userId));
  if (!user) throw dummyError(401, "Please sign in", API_ERROR_CODE.AUTH_REQUIRED);
  return toMe(user);
}
