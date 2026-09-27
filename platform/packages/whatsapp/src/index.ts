import type { OtpPurpose } from "@trainerr/enums";
import type { Logger } from "@trainerr/logger";

// Provider-agnostic WhatsApp sender. WhatsApp is the primary notification
// channel (schema.js). Feature code depends on this interface only; the
// concrete provider (Meta Cloud API, Twilio, a BSP...) is a new driver here.
export interface WhatsAppSender {
  sendOtp(phone: string, code: string, purpose: OtpPurpose): Promise<void>;
}

export const WHATSAPP_DRIVER = {
  // Logs the OTP to stdout instead of sending it. Development only.
  CONSOLE: "console",
} as const;
export type WhatsAppDriver = (typeof WHATSAPP_DRIVER)[keyof typeof WHATSAPP_DRIVER];

export interface CreateWhatsAppSenderOptions {
  driver: WhatsAppDriver;
  logger: Logger;
  appEnv: "development" | "production";
}

function createConsoleSender(logger: Logger): WhatsAppSender {
  return {
    async sendOtp(phone, code, purpose) {
      // Deliberately logs the code: this driver exists so a developer can read it.
      logger.info(`[whatsapp:console] OTP for ${phone} (${purpose}): ${code}`);
    },
  };
}

export function createWhatsAppSender({ driver, logger, appEnv }: CreateWhatsAppSenderOptions): WhatsAppSender {
  switch (driver) {
    case WHATSAPP_DRIVER.CONSOLE:
      // The console driver prints credentials - never allow it in production.
      if (appEnv === "production") {
        throw new Error("WhatsApp console driver is not allowed when APP_ENV=production");
      }
      return createConsoleSender(logger);
    default: {
      const unknownDriver: never = driver;
      throw new Error(`Unknown WhatsApp driver: ${String(unknownDriver)}`);
    }
  }
}
