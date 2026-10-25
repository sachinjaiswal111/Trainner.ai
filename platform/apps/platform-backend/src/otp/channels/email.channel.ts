import { OTP_PURPOSE, type OtpPurpose } from "@trainerr/enums";
import { email } from "../../utils/email";
import type { OtpDelivery, OtpSender } from "../otp.types";

// Email channel = message wording only. Which provider delivers it (SES or the
// dev console driver) is decided by @trainerr/email from .env via utils/email.ts,
// so no provider/config logic lives here.

// A Record (not a switch with a default) so adding a new OtpPurpose fails to
// compile until its email wording is written - no code goes out with a generic text.
const WORDING: Record<OtpPurpose, { subject: string; action: string }> = {
  [OTP_PURPOSE.ADMIN_LOGIN]: { subject: "Your Trainerr admin sign-in code", action: "sign in to the Trainerr admin console" },
  [OTP_PURPOSE.TRAINER_AUTH]: { subject: "Your Trainerr verification code", action: "verify your Trainerr account" },
  // Registration codes go to WhatsApp only today; wording exists so the Record compiles.
  [OTP_PURPOSE.REGISTER]: { subject: "Your Trainerr registration code", action: "create your Trainerr account" },
  // Same: user login codes are WhatsApp-only today.
  [OTP_PURPOSE.USER_LOGIN]: { subject: "Your Trainerr sign-in code", action: "sign in to Trainerr" },
};

function buildText({ code, purpose, ttlSeconds }: OtpDelivery): string {
  // Rounded to whole minutes (at least 1) because "expires in 300 seconds" reads badly.
  const minutes = Math.max(1, Math.round(ttlSeconds / 60));
  return [
    `Your code to ${WORDING[purpose].action} is ${code}.`,
    "",
    `It expires in ${minutes} minute${minutes === 1 ? "" : "s"} and can be used once.`,
    // Tells an unexpected recipient that ignoring it is safe - the code alone grants nothing.
    "If you did not request this code, you can ignore this email.",
  ].join("\n");
}

export const emailOtpSender: OtpSender = {
  async send(delivery) {
    // No try/catch on purpose: a delivery failure must reach requestOtp, which
    // voids the code and reports the failure instead of claiming it was sent.
    await email.send({ to: delivery.recipient, subject: WORDING[delivery.purpose].subject, text: buildText(delivery) });
  },
};
