import { createEmailSender, type EmailSender } from "@trainerr/email";
import { env } from "../config/env.config";
import { logger } from "../logger";

// App-wide singleton. Feature code imports this, never the package factory.
export const email: EmailSender = createEmailSender({
  driver: env.EMAIL_DRIVER,
  logger,
  appEnv: env.APP_ENV,
  // env.config guarantees EMAIL_FROM_ADDRESS (and paired SES keys) when EMAIL_DRIVER=ses.
  ses:
    env.EMAIL_DRIVER === "ses"
      ? {
          region: env.SES_REGION ?? env.AWS_REGION,
          fromAddress: env.EMAIL_FROM_ADDRESS!,
          fromName: env.EMAIL_FROM_NAME,
          configurationSetName: env.SES_CONFIGURATION_SET,
          credentials:
            env.SES_ACCESS_KEY_ID && env.SES_SECRET_ACCESS_KEY
              ? { accessKeyId: env.SES_ACCESS_KEY_ID, secretAccessKey: env.SES_SECRET_ACCESS_KEY }
              : undefined,
        }
      : undefined,
});
