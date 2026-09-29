import { afterEach, describe, expect, it, vi } from "vitest";
import type { Logger } from "@trainerr/logger";
import { createWhatsAppSender, WhatsAppDeliveryError } from "./index";

const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() } as unknown as Logger;
const sender = createWhatsAppSender({
  driver: "wati",
  logger,
  appEnv: "production",
  wati: {
    apiEndpoint: "https://live-mt-server.wati.io/12345/",
    accessToken: "test-token",
    otpTemplateName: "otp_template",
    otpTemplateParamName: "otp",
    broadcastName: "trainerr_otp",
  },
});

const okBody = { result: true, error: null, receivers: [{ localMessageId: "m1", isValidWhatsAppNumber: true, errors: [] }] };
const mockFetch = (impl: () => Promise<Response>) => vi.spyOn(globalThis, "fetch").mockImplementation(impl);
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe("wati driver", () => {
  it("posts the approved template with the code as a parameter", async () => {
    const fetchSpy = mockFetch(() => json(okBody));
    await sender.sendOtp("+919876543210", "123456", "trainer_auth");
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("https://live-mt-server.wati.io/12345/api/v2/sendTemplateMessage?whatsappNumber=919876543210");
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
    expect(JSON.parse(init?.body as string)).toEqual({
      template_name: "otp_template",
      broadcast_name: "trainerr_otp",
      parameters: [{ name: "otp", value: "123456" }],
    });
  });

  it.each([
    ["an HTTP error", () => json({}, 401)],
    ["result=false", () => json({ ...okBody, result: false })],
    ["an invalid WhatsApp number", () => json({ ...okBody, receivers: [{ isValidWhatsAppNumber: false, errors: [] }] })],
    ["receiver errors", () => json({ ...okBody, receivers: [{ isValidWhatsAppNumber: true, errors: ["x"] }] })],
    ["a non-JSON body", () => Promise.resolve(new Response("oops", { status: 200 }))],
    ["a network error", () => Promise.reject(new TypeError("fetch failed"))],
  ])("throws WhatsAppDeliveryError on %s, without leaking the code or token", async (_label, impl) => {
    mockFetch(impl);
    const err = await sender.sendOtp("+919876543210", "123456", "trainer_auth").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WhatsAppDeliveryError);
    expect((err as Error).message).not.toContain("123456");
    expect((err as Error).message).not.toContain("test-token");
  });

  it("requires WATI config", () => {
    expect(() => createWhatsAppSender({ driver: "wati", logger, appEnv: "development" })).toThrow();
  });
});
