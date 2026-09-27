import { Router } from "express";
import { validate } from "@trainerr/http";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { loginDto } from "./dto/login.dto";
import { requestOtpDto } from "./dto/request-otp.dto";
import { setPasswordDto } from "./dto/set-password.dto";
import { loginController } from "./controllers/auth.login.controller";
import { requestOtpController } from "./controllers/auth.request-otp.controller";
import { setPasswordController } from "./controllers/auth.set-password.controller";
import { refreshController } from "./controllers/auth.refresh.controller";
import { logoutController } from "./controllers/auth.logout.controller";
import { meController } from "./controllers/auth.me.controller";

export const authRouter: Router = Router();

authRouter.post("/otp/request", validate(requestOtpDto), requestOtpController);
authRouter.post("/password/set", validate(setPasswordDto), setPasswordController);
authRouter.post("/login", validate(loginDto), loginController);
authRouter.post("/refresh", refreshController);
authRouter.post("/logout", logoutController);
authRouter.get("/me", authenticate, meController);
