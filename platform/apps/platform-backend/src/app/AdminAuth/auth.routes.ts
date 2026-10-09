import { Router } from "express";
import { validate } from "@trainerr/http";
import { authenticate } from "../../middlewares/authenticate.middleware";
import { AdminloginDto, AdminLoginDto} from "./dto/admin-login";
import { requestOtpDto } from "./dto/request-otp.dto";
import { loginController } from "./controllers/auth.login.controller";
import { requestOtpController } from "./controllers/auth.request-otp.controller";
import { refreshController } from "./controllers/auth.refresh.controller";
import { logoutController } from "./controllers/auth.logout.controller";
import { meController } from "./controllers/auth.me.controller";

export const authRouter: Router = Router();

authRouter.post("/otp/request", validate(requestOtpDto), requestOtpController);
authRouter.post("/admin-login", validate(AdminloginDto), loginController);
authRouter.post("/refresh", refreshController);
authRouter.post("/logout", logoutController);
authRouter.get("/me", authenticate, meController);
