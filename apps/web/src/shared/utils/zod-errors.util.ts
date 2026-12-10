import type { ZodError } from "zod";

export function extractZodFieldErrors(error: ZodError): Record<string, string> {
  const fieldErrors = error.flatten().fieldErrors as Record<
    string,
    string[] | undefined
  >;
  const result: Record<string, string> = {};

  for (const [key, messages] of Object.entries(fieldErrors)) {
    if (messages?.[0]) {
      result[key] = messages[0];
    }
  }

  return result;
}
