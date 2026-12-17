import { z } from "zod";

const clientEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url("NEXT_PUBLIC_API_URL must be a valid URL")
    .default("http://localhost:5000/api/v1"),
  NEXT_PUBLIC_MODULE10_MOCK_MODE: z.enum(["true", "false"]).default("false"),
  NEXT_PUBLIC_APP_NAME: z
    .string()
    .min(1)
    .default("Final Year Project Management System"),
});

const parsed = clientEnvSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_MODULE10_MOCK_MODE: process.env.NEXT_PUBLIC_MODULE10_MOCK_MODE,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
});

if (!parsed.success) {
  console.error(
    "Invalid frontend environment variables:",
    parsed.error.flatten().fieldErrors,
  );
  throw new Error("Invalid frontend environment configuration");
}

export const env = parsed.data;
export type ClientEnv = typeof env;

export const isModule10MockEnabled =
  process.env.NODE_ENV === "development" &&
  env.NEXT_PUBLIC_MODULE10_MOCK_MODE === "true";
