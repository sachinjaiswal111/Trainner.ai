import { beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import { API_ERROR_CODE, requestTrainerOtpDto, verifyTrainerOtpDto } from "@trainerr/types";
// vi.mock calls below are hoisted above these imports.
import { requestTrainerOtp } from "./trainer-verification.request-otp.service";
import { verifyTrainerOtp } from "./trainer-verification.verify-otp.service";
import { verifyTrainerVerificationToken } from "./trainer-verification.token.service";

// In-memory auth_otps with the same semantics as the dal repository
// (reserveOtpAttempt / consumeOtp are conditional, like their SQL).
interface FakeOtp {
  id: number; phone: string; purpose: string; codeHash: string;
  expiresAt: Date; attempts: number; consumedAt: Date | null; createdAt: Date;
}
const store = vi.hoisted(() => ({ rows: [] as FakeOtp[], nextId: 1 }));
const sendOtp = vi.hoisted(() => vi.fn<(phone: string, code: string, purpose: string) => Promise<void>>());

vi.mock("../../../config/env.config", () => ({
  env: {
    OTP_HASH_SECRET: "test-otp-hash-secret-that-is-long-enough-32",
    OTP_TTL_SECONDS: 300,
    OTP_MAX_ATTEMPTS: 3,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
    TRAINER_VERIFICATION_SECRET: "test-trainer-verification-secret-32-chars",
    TRAINER_VERIFICATION_TOKEN_TTL_SECONDS: 1800,
  },
}));
vi.mock("../../../logger", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("../../../utils/whatsapp", () => ({ whatsapp: { sendOtp } }));
vi.mock("@trainerr/dal", () => {
  const unconsumed = (phone: string, purpose: string) =>
    store.rows.filter((r) => r.phone === phone && r.purpose === purpose && !r.consumedAt);
  return {
    withTransaction: <T>(fn: (tx: unknown) => Promise<T>) => fn({}),
    adminsRepository: {},
    usersRepository: {},
    authOtpsRepository: {
      async insertOtp(v: Pick<FakeOtp, "phone" | "purpose" | "codeHash" | "expiresAt">) {
        const row: FakeOtp = { ...v, id: store.nextId++, attempts: 0, consumedAt: null, createdAt: new Date() };
        store.rows.push(row);
        return row;
      },
      async findLatestUnconsumedOtp(phone: string, purpose: string) {
        return unconsumed(phone, purpose).sort((a, b) => b.id - a.id)[0];
      },
      async consumeAllOtps(phone: string, purpose: string) {
        unconsumed(phone, purpose).forEach((r) => (r.consumedAt = new Date()));
      },
      async reserveOtpAttempt(id: number, max: number) {
        const row = store.rows.find((r) => r.id === id);
        if (!row || row.consumedAt || row.attempts >= max) return undefined;
        return ++row.attempts;
      },
      async consumeOtp(id: number) {
        const row = store.rows.find((r) => r.id === id);
        if (!row || row.consumedAt) return false;
        row.consumedAt = new Date();
        return true;
      },
    },
  };
});


const PHONE = "+919876543210";
const lastSentCode = () => sendOtp.mock.calls.at(-1)![1];
const wrongCode = (code: string) => (code === "000000" ? "111111" : "000000");
const expectCode = (p: Promise<unknown>, code: string) => expect(p).rejects.toMatchObject({ code });

beforeEach(() => {
  store.rows = [];
  store.nextId = 1;
  sendOtp.mockReset().mockResolvedValue(undefined);
  vi.useRealTimers();
});

describe("requestTrainerOtp", () => {
  it("sends a 6-digit code with the trainer_auth purpose and stores only its hash", async () => {
    const res = await requestTrainerOtp({ whatsappNumber: PHONE });
    expect(res).toEqual({ expiresInSeconds: 300, resendAvailableInSeconds: 60 });
    const [phone, code, purpose] = sendOtp.mock.calls[0]!;
    expect(phone).toBe(PHONE);
    expect(code).toMatch(/^\d{6}$/);
    expect(purpose).toBe("trainer_auth");
    expect(store.rows).toHaveLength(1);
    expect(store.rows[0]!.codeHash).not.toContain(code);
    expect(store.rows[0]!.codeHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects a resend within the cooldown with retryAfterSeconds", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const err = await requestTrainerOtp({ whatsappNumber: PHONE }).catch((e: unknown) => e);
    expect(err).toMatchObject({ statusCode: 429, code: API_ERROR_CODE.OTP_RESEND_COOLDOWN });
    expect((err as { errors: { retryAfterSeconds: number }[] }).errors[0]!.retryAfterSeconds).toBeGreaterThan(0);
    expect(sendOtp).toHaveBeenCalledTimes(1);
  });

  it("allows a resend after the cooldown and invalidates the older code", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const firstCode = lastSentCode();
    store.rows[0]!.createdAt = new Date(Date.now() - 61_000);
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const secondCode = lastSentCode();
    if (firstCode !== secondCode) {
      await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: firstCode }), API_ERROR_CODE.OTP_INVALID);
    }
    await expect(verifyTrainerOtp({ whatsappNumber: PHONE, otp: secondCode })).resolves.toBeDefined();
  });

  it("surfaces a WhatsApp delivery failure, voids the code and does not block a retry", async () => {
    sendOtp.mockRejectedValueOnce(new Error("WATI responded with HTTP 500"));
    const err = await requestTrainerOtp({ whatsappNumber: PHONE }).catch((e: unknown) => e);
    expect(err).toMatchObject({ statusCode: 503, code: API_ERROR_CODE.WHATSAPP_DELIVERY_FAILED });
    expect(store.rows[0]!.consumedAt).not.toBeNull();
    await expect(requestTrainerOtp({ whatsappNumber: PHONE })).resolves.toBeDefined();
  });
});

describe("verifyTrainerOtp", () => {
  it("verifies the correct code and returns a trainer verification token", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const res = await verifyTrainerOtp({ whatsappNumber: PHONE, otp: lastSentCode() });
    expect(res.whatsappNumber).toBe(PHONE);
    expect(res.expiresInSeconds).toBe(1800);
    expect(verifyTrainerVerificationToken(res.verificationToken)).toBe(PHONE);
  });

  it("rejects an invalid code", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: wrongCode(lastSentCode()) }), API_ERROR_CODE.OTP_INVALID);
  });

  it("rejects when no code was requested", async () => {
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: "123456" }), API_ERROR_CODE.OTP_INVALID);
  });

  it("rejects an expired code", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    store.rows[0]!.expiresAt = new Date(Date.now() - 1);
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: lastSentCode() }), API_ERROR_CODE.OTP_EXPIRED);
  });

  it("prevents replay of a used code", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const code = lastSentCode();
    await verifyTrainerOtp({ whatsappNumber: PHONE, otp: code });
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: code }), API_ERROR_CODE.OTP_INVALID);
  });

  it("lets only one of two concurrent correct submissions succeed", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const code = lastSentCode();
    const results = await Promise.allSettled([
      verifyTrainerOtp({ whatsappNumber: PHONE, otp: code }),
      verifyTrainerOtp({ whatsappNumber: PHONE, otp: code }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("locks the code after the maximum attempts, even for the right code", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const code = lastSentCode();
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: wrongCode(code) }), API_ERROR_CODE.OTP_INVALID);
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: wrongCode(code) }), API_ERROR_CODE.OTP_INVALID);
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: wrongCode(code) }), API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: code }), API_ERROR_CODE.OTP_TOO_MANY_ATTEMPTS);
  });

  it("does not let concurrent wrong guesses exceed the attempt limit", async () => {
    await requestTrainerOtp({ whatsappNumber: PHONE });
    const bad = wrongCode(lastSentCode());
    await Promise.allSettled(Array.from({ length: 10 }, () => verifyTrainerOtp({ whatsappNumber: PHONE, otp: bad })));
    expect(store.rows[0]!.attempts).toBe(3);
  });

  it("ignores admin-purpose OTPs for the same number", async () => {
    store.rows.push({
      id: store.nextId++, phone: PHONE, purpose: "password_set", codeHash: "x",
      expiresAt: new Date(Date.now() + 60_000), attempts: 0, consumedAt: null, createdAt: new Date(),
    });
    await expectCode(verifyTrainerOtp({ whatsappNumber: PHONE, otp: "123456" }), API_ERROR_CODE.OTP_INVALID);
    await requestTrainerOtp({ whatsappNumber: PHONE }); // admin OTP doesn't trigger the trainer cooldown
    expect(store.rows[0]!.consumedAt).toBeNull(); // nor gets invalidated by it
  });
});

describe("trainer OTP DTOs", () => {
  it("accept a 6-digit code and an E.164 number, reject anything else", () => {
    expect(verifyTrainerOtpDto.safeParse({ whatsappNumber: PHONE, otp: "123456" }).success).toBe(true);
    for (const otp of ["12345", "1234567", "abcdef", "12 456", ""]) {
      expect(verifyTrainerOtpDto.safeParse({ whatsappNumber: PHONE, otp }).success).toBe(false);
    }
    expect(requestTrainerOtpDto.safeParse({ whatsappNumber: PHONE }).success).toBe(true);
    expect(requestTrainerOtpDto.safeParse({ whatsappNumber: "9876543210" }).success).toBe(false);
  });
});

describe("trainer verification token", () => {
  it("rejects a token signed with a different secret (e.g. an admin JWT)", () => {
    const forged = jwt.sign({ whatsappNumber: PHONE, purpose: "trainer_whatsapp_verified" }, "some-other-secret-that-is-32-chars-long");
    expect(() => verifyTrainerVerificationToken(forged)).toThrow();
  });
});
