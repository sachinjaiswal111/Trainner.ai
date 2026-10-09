import type { OtpPurpose } from "@trainerr/enums";
import type { Logger } from "@trainerr/logger";

// Provider-agnostic WhatsApp sender. WhatsApp is the primary notification
// channel (schema.js). Feature code depends on this interface only; the
// concrete provider (Meta Cloud API, Twilio, a BSP...) is a new driver here.
export interface WhatsAppSender {
  // Resolves only when the provider ACCEPTED the message; otherwise throws
  // WhatsAppDeliveryError. Never report an OTP as sent after a throw.
  sendOtp(phone: string, code: string, purpose: OtpPurpose): Promise<void>;

}

export const WHATSAPP_DRIVER = {
  // Logs the OTP to stdout instead of sending it. Development only.
  CONSOLE: "console",
  // WATI (WhatsApp BSP) - sends an approved template message.
  WATI: "wati",
} as const;
export type WhatsAppDriver = (typeof WHATSAPP_DRIVER)[keyof typeof WHATSAPP_DRIVER];

// The provider rejected or could not be reached. The message is safe to log
// (never contains the code or credentials).
export class WhatsAppDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WhatsAppDeliveryError";
  }
}

export interface WatiConfig {
  // Tenant API endpoint from the WATI dashboard, e.g. https://live-mt-server.wati.io/<tenant_id>
  apiEndpoint: string;
  accessToken: string;
  // An APPROVED WATI template whose body contains the OTP variable.
  otpTemplateName: string;
  // The template variable (case-sensitive) that receives the code.
  otpTemplateParamName: string;
  broadcastName: string;
  timeoutMs?: number;
}

export interface CreateWhatsAppSenderOptions {
  driver: WhatsAppDriver;
  logger: Logger;
  appEnv: "development" | "production";
  wati?: WatiConfig;
}

function createConsoleSender(logger: Logger): WhatsAppSender {
  return {
    async sendOtp(phone, code, purpose) {
      // Deliberately logs the code: this driver exists so a developer can read it.
      // NOTHING is sent to WhatsApp.
      logger.info(`[whatsapp:console] NOT SENT (console driver) - OTP for ${phone} (${purpose}): ${code}`);
    },
  };
}

// Response shape of POST /api/v2/sendTemplateMessage (WATI help center:
// "How to track template message delivery ... using Wati webhooks").
interface WatiSendTemplateResponse {
  result?: boolean;
  error?: unknown;
  receivers?: { localMessageId?: string; isValidWhatsAppNumber?: boolean; errors?: unknown[] }[];
}

function createWatiSender(logger: Logger, config: WatiConfig): WhatsAppSender {
  const baseUrl = config.apiEndpoint.replace(/\/+$/, "");
  return {
    async sendOtp(phone, code, purpose) {
      // WATI identifies numbers as country code + number, without the "+".
      const whatsappNumber = phone.replace(/^\+/, "");
      const url = `${baseUrl}/api/v2/sendTemplateMessage?whatsappNumber=${encodeURIComponent(whatsappNumber)}`;

      let response: Response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${config.accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            template_name: config.otpTemplateName,
            broadcast_name: config.broadcastName,
            parameters: [{ name: config.otpTemplateParamName, value: code }],
          }),
          signal: AbortSignal.timeout(config.timeoutMs ?? 10_000),
        });
      } catch (err) {
        throw new WhatsAppDeliveryError(`WATI request failed: ${err instanceof Error ? err.name : "unknown"}`);
      }

      if (!response.ok) {
        throw new WhatsAppDeliveryError(`WATI responded with HTTP ${response.status}`);
      }

      const body = (await response.json().catch(() => null)) as WatiSendTemplateResponse | null;
      const receiver = body?.receivers?.[0];
      if (!body?.result || (receiver && (receiver.isValidWhatsAppNumber === false || (receiver.errors?.length ?? 0) > 0))) {
        // WATI's error fields describe the failure, not the code - safe to log.
        throw new WhatsAppDeliveryError(
          `WATI rejected the message: ${JSON.stringify({ error: body?.error ?? null, receiverErrors: receiver?.errors ?? [], validNumber: receiver?.isValidWhatsAppNumber })}`,
        );
      }
      logger.info("[whatsapp:wati] template accepted", { purpose, localMessageId: receiver?.localMessageId });
    },
  };
}

export function createWhatsAppSender({ driver, logger, appEnv, wati }: CreateWhatsAppSenderOptions): WhatsAppSender {
  switch (driver) {
    case WHATSAPP_DRIVER.CONSOLE:
      // The console driver prints credentials - never allow it in production.
      if (appEnv === "production") {
        throw new Error("WhatsApp console driver is not allowed when APP_ENV=production");
      }
      return createConsoleSender(logger);
    case WHATSAPP_DRIVER.WATI:
      if (!wati) throw new Error("WhatsApp wati driver requires WATI configuration");
      return createWatiSender(logger, wati);
    default: {
      const unknownDriver: never = driver;
      throw new Error(`Unknown WhatsApp driver: ${String(unknownDriver)}`);
    }
  }
}
