import { env } from "./env";

export const appConfig = {
  name: env.NEXT_PUBLIC_APP_NAME,
  apiUrl: env.NEXT_PUBLIC_API_URL,
  requestTimeoutMs: 15_000,
} as const;

export type AppConfig = typeof appConfig;
