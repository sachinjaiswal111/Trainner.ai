import { Router } from "express";
import { ApiSuccessResponse, asyncHandler } from "@trainerr/http";
import type { UserMe } from "@trainerr/types";
import { authenticateUser } from "../../middlewares/authenticate-user.middleware";
import { loginRouter } from "./login/login.routes";
import { registerRouter } from "./register/register.routes";
import { clearUserSessionCookie } from "./utils/user-session";

// User (trainer/buyer) auth. Separate from /auth (admin). One sub-router per
// flow; /me is the only authenticated route, /logout is open on purpose.
export const userAuthRouter: Router = Router();

userAuthRouter.use("/register", registerRouter);
userAuthRouter.use("/login", loginRouter);

// Answered from the verified session token alone (no DB call): authenticateUser
// already rejected a missing (AUTH_REQUIRED) or bad/expired (AUTH_TOKEN_INVALID) cookie.
userAuthRouter.get(
  "/me",
  authenticateUser,
  asyncHandler(async (req, res) => {
    const { userId, email, whatsappNumber, role, onboardingStep } = req.userSession!;
    new ApiSuccessResponse<UserMe>("Signed in", { userId, email, whatsappNumber, role, onboardingStep }).send(res);
  }),
);

// Clears the httpOnly session cookie (page JS can't). Deliberately NOT behind
// authenticateUser: logging out with an expired or broken cookie must still
// remove it, so this always answers 200. The JWT is stateless - a copy of the
// token stays valid until it expires (no server-side revocation yet).
userAuthRouter.post("/logout", (_req, res) => {
  clearUserSessionCookie(res);
  new ApiSuccessResponse("Logged out", null).send(res);
});
