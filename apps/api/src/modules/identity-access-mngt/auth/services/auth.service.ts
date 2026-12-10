import {
  AuditAction,
  AuditEntityType,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  sha256,
  verifyPassword,
  verifyRefreshToken,
} from "../../../../shared/index.js";
import { authRepository } from "../repository/index.js";
import type {
  AuthResult,
  AuthUserDto,
  LoginInput,
  RequestContext,
} from "../types/index.js";
import { issueAuthTokens, toAuthUserDto } from "./auth-token.helper.js";

export const authService = {
  async login(input: LoginInput, ctx: RequestContext): Promise<AuthResult> {
    const user = await authRepository.findUserByIdentifier(input.identifier);

    if (!user) {
      await authRepository.createAuditLog({
        actorId: null,
        action: AuditAction.LOGIN_FAILED,
        entityType: AuditEntityType.USER,
        metadata: { identifier: input.identifier, reason: "USER_NOT_FOUND" },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      throw new UnauthorizedError("Invalid credentials");
    }

    const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
    if (!isPasswordValid) {
      await authRepository.createAuditLog({
        actorId: user.id,
        action: AuditAction.LOGIN_FAILED,
        entityType: AuditEntityType.USER,
        entityId: user.id,
        metadata: { reason: "INVALID_PASSWORD" },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      throw new UnauthorizedError("Invalid credentials");
    }

    if (!user.isActive) {
      await authRepository.createAuditLog({
        actorId: user.id,
        action: AuditAction.LOGIN_FAILED,
        entityType: AuditEntityType.USER,
        entityId: user.id,
        metadata: { reason: "ACCOUNT_DEACTIVATED" },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
      throw new ForbiddenError("Your account has been deactivated");
    }

    const tokens = await issueAuthTokens(user, ctx);

    await authRepository.createAuditLog({
      actorId: user.id,
      action: AuditAction.LOGIN_SUCCESS,
      entityType: AuditEntityType.USER,
      entityId: user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { user: toAuthUserDto(user), tokens };
  },

  async refresh(
    rawRefreshToken: string | undefined,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedError("Refresh token is missing");
    }

    const payload = verifyRefreshToken(rawRefreshToken);
    const storedToken = await authRepository.findRefreshTokenByHash(
      sha256(rawRefreshToken),
    );

    if (
      !storedToken ||
      storedToken.id !== payload.tokenId ||
      storedToken.revokedAt !== null ||
      storedToken.expiresAt <= new Date()
    ) {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }

    if (!storedToken.user.isActive) {
      await authRepository.revokeRefreshToken(storedToken.id);
      throw new ForbiddenError("Your account has been deactivated");
    }

    await authRepository.revokeRefreshToken(storedToken.id);
    const tokens = await issueAuthTokens(storedToken.user, ctx);

    await authRepository.createAuditLog({
      actorId: storedToken.user.id,
      action: AuditAction.TOKEN_REFRESHED,
      entityType: AuditEntityType.REFRESH_TOKEN,
      entityId: storedToken.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { user: toAuthUserDto(storedToken.user), tokens };
  },

  async logout(
    rawRefreshToken: string | undefined,
    actorId: string | null,
    ctx: RequestContext,
  ): Promise<void> {
    if (rawRefreshToken) {
      await authRepository.revokeRefreshTokenByHash(sha256(rawRefreshToken));
    }

    if (actorId) {
      await authRepository.createAuditLog({
        actorId,
        action: AuditAction.LOGOUT,
        entityType: AuditEntityType.USER,
        entityId: actorId,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });
    }
  },

  async getMe(userId: string): Promise<AuthUserDto> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundError("User account not found");
    }
    return toAuthUserDto(user);
  },
};
