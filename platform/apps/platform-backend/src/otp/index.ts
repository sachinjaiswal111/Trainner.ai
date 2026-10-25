// Public entry of the OTP module - features import from "../../otp" only.
// channels/ (otpSenders) is deliberately NOT exported: sending a code directly
// would skip requestOtp's store/void-on-failure safety.
export { requestOtp } from "./otp.request.service";
export { verifyOtp } from "./otp.verify.service";
export {
  OTP_CHANNEL,
  type OtpChannel,
  type RequestOtpInput,
  type RequestOtpResult,
  type VerifyOtpInput,
} from "./otp.types";
