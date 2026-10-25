import { whatsapp } from "../../utils/whatsapp";
import type { OtpSender } from "../otp.types";

// WhatsApp channel. No message text here: WhatsApp only allows pre-approved
// templates, so the wording lives in the provider template (WATI) and we pass
// just the code. Provider choice (WATI or the dev console driver) is made by
// @trainerr/whatsapp from .env via utils/whatsapp.ts.
export const whatsappOtpSender: OtpSender = {
  // ttlSeconds is unused: the approved template has a fixed expiry text.
  async send({ recipient, code, purpose }) {
    // No try/catch on purpose: a delivery failure must reach requestOtp, which
    // voids the code and reports the failure instead of claiming it was sent.
    await whatsapp.sendOtp(recipient, code, purpose);
  },
};
