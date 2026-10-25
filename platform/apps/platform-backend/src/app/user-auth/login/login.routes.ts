import { Router } from "express";
import { validate } from "@trainerr/http";
import { loginPasswordController } from "./controllers/login.password.controller";
import { loginRequestOtpController } from "./controllers/login.request-otp.controller";
import { loginVerifyOtpController } from "./controllers/login.verify-otp.controller";
import { requestUserOtpDto, userOtpLoginDto, userPasswordLoginDto } from "./login.dto";

// Two independent ways in - the frontend picks one: WhatsApp number + password,
// or WhatsApp number + WhatsApp OTP. validate() runs BEFORE every controller.
export const loginRouter: Router = Router();

loginRouter.post("/password", validate(userPasswordLoginDto), loginPasswordController);
loginRouter.post("/request-otp", validate(requestUserOtpDto), loginRequestOtpController);
loginRouter.post("/verify-otp", validate(userOtpLoginDto), loginVerifyOtpController);
