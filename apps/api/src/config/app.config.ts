import { corsConfig } from "./cors.config.js";
import { env } from "./env.js";
import { jwtConfig } from "./jwt.config.js";

export const appConfig = {
  env: env.NODE_ENV,
  isProduction: env.NODE_ENV === "production",
  port: env.PORT,
  cors: corsConfig,
  jwt: jwtConfig,
} as const;

export type AppConfig = typeof appConfig;
