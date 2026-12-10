import crypto from "node:crypto";
import { appConfig } from "../../../../config/index.js";
import { sha256, signAccessToken, signRefreshToken } from "../../../../shared/index.js";
import { authRepository } from "../repository/index.js";
import type { AuthTokens, AuthUserDto, RequestContext } from "../types/index.js";

export function toAuthUserDto(user: {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string | null;
  studentId: string | null;
  role: AuthUserDto["role"];
  firstLoginSetup: { isCompleted: boolean; mustChangePassword: boolean } | null;
}): AuthUserDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    studentId: user.studentId,
    role: user.role,
    firstLoginCompleted: user.firstLoginSetup?.isCompleted ?? true,
    mustChangePassword: user.firstLoginSetup?.mustChangePassword ?? false,
  };
}

export async function issueAuthTokens(
  user: { id: string; username: string; role: AuthUserDto["role"] },
  ctx: RequestContext,
): Promise<AuthTokens> {
  const tokenId = crypto.randomUUID();
  const accessToken = signAccessToken({
    sub: user.id,
    username: user.username,
    role: user.role,
  });
  const refreshToken = signRefreshToken({
    sub: user.id,
    tokenId,
  });

  const maxAgeMs =
    appConfig.jwt.refresh.cookieOptions.maxAge ?? 7 * 24 * 60 * 60 * 1000;

  await authRepository.createRefreshToken({
    id: tokenId,
    userId: user.id,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + maxAgeMs),
    ipAddress: ctx.ipAddress,
    userAgent: ctx.userAgent,
  });

  return { accessToken, refreshToken };
}
