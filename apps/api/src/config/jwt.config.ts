import type { CookieOptions } from "express";
import { env } from "./env.js";

export interface JwtTokenConfig {
  secret: string;
  expiresIn: string;
  cookieName: string;
  cookieOptions: CookieOptions;
}

export interface JwtConfig {
  access: JwtTokenConfig;
  refresh: JwtTokenConfig;
}

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production" ? true : env.JWT_COOKIE_SECURE,
  sameSite: env.JWT_COOKIE_SAME_SITE,
  path: "/",
};

export const jwtConfig: JwtConfig = {
  access: {
    secret: env.JWT_ACCESS_SECRET,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    cookieName: env.JWT_ACCESS_COOKIE_NAME,
    cookieOptions: {
      ...baseCookieOptions,
      maxAge: env.JWT_ACCESS_COOKIE_MAX_AGE_MS,
    },
  },
  refresh: {
    secret: env.JWT_REFRESH_SECRET,
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    cookieName: env.JWT_REFRESH_COOKIE_NAME,
    cookieOptions: {
      ...baseCookieOptions,
      maxAge: env.JWT_REFRESH_COOKIE_MAX_AGE_MS,
    },
  },
};
