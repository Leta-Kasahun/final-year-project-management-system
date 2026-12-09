import crypto from "node:crypto";

function sanitizeNamePart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function generateUsername(
  firstName: string,
  lastName: string,
  suffix?: string,
): string {
  const first = sanitizeNamePart(firstName) || "u";
  const last = sanitizeNamePart(lastName) || "user";
  const tag = suffix ?? String(crypto.randomInt(1000, 10000));

  return `${first}${last}${tag}`;
}
