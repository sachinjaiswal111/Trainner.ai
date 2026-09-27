import { createWhatsAppSender, type WhatsAppSender } from "@trainerr/whatsapp";
import { env } from "../config/env.config";
import { logger } from "../logger";

// App-wide singleton. Feature code imports this, never the package factory.
export const whatsapp: WhatsAppSender = createWhatsAppSender({
  driver: env.WHATSAPP_DRIVER,
  logger,
  appEnv: env.APP_ENV,
});
