import { createWhatsAppSender, type WhatsAppSender } from "@trainerr/whatsapp";
import { env } from "../config/env.config";
import { logger } from "../logger";

// App-wide singleton. Feature code imports this, never the package factory.
export const whatsapp: WhatsAppSender = createWhatsAppSender({
  driver: env.WHATSAPP_DRIVER,
  logger,
  appEnv: env.APP_ENV,
  // env.config guarantees these are set when WHATSAPP_DRIVER=wati.
  wati:
    env.WHATSAPP_DRIVER === "wati"
      ? {
          apiEndpoint: env.WATI_API_ENDPOINT!,
          accessToken: env.WATI_ACCESS_TOKEN!,
          otpTemplateName: env.WATI_OTP_TEMPLATE_NAME!,
          otpTemplateParamName: env.WATI_OTP_TEMPLATE_PARAM_NAME!,
          broadcastName: env.WATI_BROADCAST_NAME,
        }
      : undefined,
});
