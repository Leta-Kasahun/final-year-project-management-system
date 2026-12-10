import type { Request, Response } from "express";
import { appConfig } from "../../../../config/index.js";
import {
  UnauthorizedError,
  asyncHandler,
  clearAuthCookies,
  setAuthCookies,
} from "../../../../shared/index.js";
import { authAccountService, authService } from "../services/index.js";
import type {
  ChangePasswordInput,
  FirstLoginSetupInput,
  LoginInput,
  RequestContext,
} from "../types/index.js";

function extractRequestContext(req: Request): RequestContext {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get("user-agent") ?? null,
  };
}

export const authController = {
  login: asyncHandler(async (req: Request, res: Response) => {
    const input = req.body as LoginInput;
    const { user, tokens } = await authService.login(input, extractRequestContext(req));
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "Signed in successfully",
      data: { user },
    });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const rawRefreshToken = req.cookies?.[appConfig.jwt.refresh.cookieName] as
      | string
      | undefined;
    const { user, tokens } = await authService.refresh(
      rawRefreshToken,
      extractRequestContext(req),
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "Session refreshed",
      data: { user },
    });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const rawRefreshToken = req.cookies?.[appConfig.jwt.refresh.cookieName] as
      | string
      | undefined;

    await authService.logout(
      rawRefreshToken,
      req.user?.id ?? null,
      extractRequestContext(req),
    );
    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Signed out successfully",
    });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const user = await authService.getMe(req.user.id);
    res.status(200).json({ success: true, data: { user } });
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const input = req.body as ChangePasswordInput;
    const { user, tokens } = await authAccountService.changePassword(
      req.user.id,
      input,
      extractRequestContext(req),
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
      data: { user },
    });
  }),

  completeFirstLoginSetup: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const input = req.body as FirstLoginSetupInput;
    const { user, tokens } = await authAccountService.completeFirstLoginSetup(
      req.user.id,
      input,
      extractRequestContext(req),
    );
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

    res.status(200).json({
      success: true,
      message: "First-login setup completed successfully",
      data: { user },
    });
  }),
};
