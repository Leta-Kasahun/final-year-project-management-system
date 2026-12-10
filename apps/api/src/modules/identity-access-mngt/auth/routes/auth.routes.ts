import { Router } from "express";
import {
  authRateLimiter,
  authenticate,
  validate,
} from "../../../../middlewares/index.js";
import { authController } from "../controllers/index.js";
import {
  changePasswordBodySchema,
  firstLoginSetupBodySchema,
  loginBodySchema,
} from "../schemas/index.js";

export const authRouter = Router();

authRouter.post(
  "/login",
  authRateLimiter,
  validate({ body: loginBodySchema }),
  authController.login,
);

authRouter.post("/refresh", authRateLimiter, authController.refresh);

authRouter.post("/logout", authController.logout);

authRouter.get("/me", authenticate, authController.me);

authRouter.post(
  "/change-password",
  authRateLimiter,
  authenticate,
  validate({ body: changePasswordBodySchema }),
  authController.changePassword,
);

authRouter.post(
  "/first-login-setup",
  authRateLimiter,
  authenticate,
  validate({ body: firstLoginSetupBodySchema }),
  authController.completeFirstLoginSetup,
);
