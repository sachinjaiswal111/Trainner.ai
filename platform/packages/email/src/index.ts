import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import type { Logger } from "@trainerr/logger";

// Provider-agnostic transactional email sender. Feature code builds the
// message (subject/body) and depends on this interface only; the concrete
// provider is a driver here. Knows nothing about OTPs or auth.
export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSender {
  // Resolves only when the provider ACCEPTED the message; otherwise throws
  // EmailDeliveryError. Never report an email as sent after a throw.
  send(message: EmailMessage): Promise<void>;
}

export const EMAIL_DRIVER = {
  // Logs the message to stdout instead of sending it. Development only.
  CONSOLE: "console",
  // AWS Simple Email Service (SESv2 SendEmail).
  SES: "ses",
} as const;
export type EmailDriver = (typeof EMAIL_DRIVER)[keyof typeof EMAIL_DRIVER];

// The provider rejected or could not be reached. The message is safe to log
// (never contains the email body or credentials).
export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

export interface SesConfig {
  region: string;
  // A verified SES identity (address or an address on a verified domain).
  fromAddress: string;
  fromName: string;
  configurationSetName?: string;
  // Omit to use the AWS SDK default credential provider chain (env vars,
  // shared config, instance/task role...).
  credentials?: { accessKeyId: string; secretAccessKey: string };
  timeoutMs?: number;
}

export interface CreateEmailSenderOptions {
  driver: EmailDriver;
  logger: Logger;
  appEnv: "development" | "production";
  ses?: SesConfig;
}

function createConsoleSender(logger: Logger): EmailSender {
  return {
    async send({ to, subject, text }) {
      // Deliberately logs the body (it may hold a code): this driver exists so
      // a developer can read it. NOTHING is emailed.
      logger.info(`[email:console] NOT SENT (console driver) - to ${to} | ${subject}\n${text}`);
    },
  };
}

// RFC 5322 display name: quoted, with `"` and `\` escaped.
export function formatFromAddress(name: string, address: string): string {
  return `"${name.replace(/["\\]/g, "\\$&")}" <${address}>`;
}

export function createSesSender(logger: Logger, config: SesConfig, client?: SESv2Client): EmailSender {
  const ses =
    client ??
    new SESv2Client({
      region: config.region,
      ...(config.credentials ? { credentials: config.credentials } : {}),
      requestHandler: { requestTimeout: config.timeoutMs ?? 10_000 },
    });
  const from = formatFromAddress(config.fromName, config.fromAddress);

  return {
    async send({ to, subject, text, html }) {
      let messageId: string | undefined;
      try {
        const result = await ses.send(
          new SendEmailCommand({
            FromEmailAddress: from,
            Destination: { ToAddresses: [to] },
            Content: {
              Simple: {
                Subject: { Data: subject, Charset: "UTF-8" },
                Body: {
                  Text: { Data: text, Charset: "UTF-8" },
                  ...(html ? { Html: { Data: html, Charset: "UTF-8" } } : {}),
                },
              },
            },
            ...(config.configurationSetName ? { ConfigurationSetName: config.configurationSetName } : {}),
          }),
        );
        messageId = result.MessageId;
      } catch (err) {
        // Only the error NAME (e.g. MessageRejected, AccessDeniedException,
        // TimeoutError) - SDK messages can echo request details.
        throw new EmailDeliveryError(`SES SendEmail failed: ${err instanceof Error ? err.name : "unknown"}`);
      }
      if (!messageId) throw new EmailDeliveryError("SES SendEmail returned no MessageId");
      logger.info("[email:ses] message accepted", { messageId });
    },
  };
}

export function createEmailSender({ driver, logger, appEnv, ses }: CreateEmailSenderOptions): EmailSender {
  switch (driver) {
    case EMAIL_DRIVER.CONSOLE:
      // The console driver prints credentials (OTPs) - never allow it in production.
      if (appEnv === "production") {
        throw new Error("Email console driver is not allowed when APP_ENV=production");
      }
      return createConsoleSender(logger);
    case EMAIL_DRIVER.SES:
      if (!ses) throw new Error("Email ses driver requires SES configuration");
      return createSesSender(logger, ses);
    default: {
      const unknownDriver: never = driver;
      throw new Error(`Unknown email driver: ${String(unknownDriver)}`);
    }
  }
}
