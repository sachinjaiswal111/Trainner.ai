import { Router } from "express";
import { validate } from "@trainerr/http";
import { registerRequestOtpController } from "./controllers/register.request-otp.controller";
import { registerVerifyController } from "./controllers/register.verify.controller";
import { registerRequestOtpDto, registerVerifyDto } from "./register.dto";

// validate() runs BEFORE the controller: a bad body is rejected with 400 before
// any OTP is sent (request-otp) or attempted/consumed (verify).
export const registerRouter: Router = Router();

registerRouter.post("/request-otp", validate(registerRequestOtpDto), registerRequestOtpController);
registerRouter.post("/verify", validate(registerVerifyDto), registerVerifyController);

