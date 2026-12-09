import type { Response } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { appConfig } from "../../config/index.js";
import type { UserRole } from "../../generated/prisma/client.js";

export interface AccessTokenPayload {
  sub: string;
  username: string;
  role: UserRole;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenId: string;
}

type JwtExpiresIn = Exclude<SignOptions["expiresIn"], undefined>;

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, appConfig.jwt.access.secret, {
    expiresIn: appConfig.jwt.access.expiresIn as JwtExpiresIn,
  });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, appConfig.jwt.refresh.secret, {
    expiresIn: appConfig.jwt.refresh.expiresIn as JwtExpiresIn,
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, appConfig.jwt.access.secret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, appConfig.jwt.refresh.secret) as RefreshTokenPayload;
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  res.cookie(
    appConfig.jwt.access.cookieName,
    accessToken,
    appConfig.jwt.access.cookieOptions,
  );
  res.cookie(
    appConfig.jwt.refresh.cookieName,
    refreshToken,
    appConfig.jwt.refresh.cookieOptions,
  );
}

export function clearAuthCookies(res: Response): void {
  const { maxAge: _accessMaxAge, ...accessClearOptions } =
    appConfig.jwt.access.cookieOptions;
  const { maxAge: _refreshMaxAge, ...refreshClearOptions } =
    appConfig.jwt.refresh.cookieOptions;

  res.clearCookie(appConfig.jwt.access.cookieName, accessClearOptions);
  res.clearCookie(appConfig.jwt.refresh.cookieName, refreshClearOptions);
}
