import { OTP_CHANNEL, type OtpChannel, type OtpSender } from "../otp.types";
import { emailOtpSender } from "./email.channel";
import { whatsappOtpSender } from "./whatsapp.channel";

// Channel registry: requestOtp looks the sender up here instead of branching
// with if/switch, so the services never change when a channel is added.
// Record<OtpChannel, ...> makes a new OTP_CHANNEL value fail to compile until
// its sender is registered - a channel can't exist without a way to send.
export const otpSenders: Record<OtpChannel, OtpSender> = {
  [OTP_CHANNEL.EMAIL]: emailOtpSender,
  [OTP_CHANNEL.WHATSAPP]: whatsappOtpSender,
};