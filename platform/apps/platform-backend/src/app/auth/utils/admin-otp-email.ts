import type { EmailMessage } from "@trainerr/email";

export function buildAdminOtpEmail(to: string, code: string, ttlSeconds: number): EmailMessage {
  const minutes = Math.max(1, Math.round(ttlSeconds / 60));
  return {
    to,
    subject: "Your Trainerr admin sign-in code",
    text: [
      `Your Trainerr admin sign-in code is ${code}.`,
      "",
      `It expires in ${minutes} minute${minutes === 1 ? "" : "s"} and can be used once.`,
      "If you did not try to sign in, you can ignore this email.",
    ].join("\n"),
  };
}
