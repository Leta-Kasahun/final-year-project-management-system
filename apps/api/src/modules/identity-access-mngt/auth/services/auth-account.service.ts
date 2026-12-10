import { UserRole } from "../../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  hashPassword,
  verifyPassword,
} from "../../../../shared/index.js";
import { authRepository } from "../repository/index.js";
import type {
  AuthResult,
  ChangePasswordInput,
  FirstLoginSetupInput,
  RequestContext,
} from "../types/index.js";
import { issueAuthTokens, toAuthUserDto } from "./auth-token.helper.js";

export const authAccountService = {
  async changePassword(
    userId: string,
    input: ChangePasswordInput,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundError("User account not found");
    }

    const isCurrentValid = await verifyPassword(
      input.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    const newPasswordHash = await hashPassword(input.newPassword);
    const updatedUser = await authRepository.updatePasswordAndRevokeTokens(
      user.id,
      newPasswordHash,
    );
    const tokens = await issueAuthTokens(updatedUser, ctx);

    await authRepository.createAuditLog({
      actorId: user.id,
      action: AuditAction.PASSWORD_CHANGED,
      entityType: AuditEntityType.USER,
      entityId: user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { user: toAuthUserDto(updatedUser), tokens };
  },

  async completeFirstLoginSetup(
    userId: string,
    input: FirstLoginSetupInput,
    ctx: RequestContext,
  ): Promise<AuthResult> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundError("User account not found");
    }

    if (!user.firstLoginSetup || user.firstLoginSetup.isCompleted) {
      throw new BadRequestError("First-login setup is already completed");
    }

    if (user.role === UserRole.STUDENT && !input.studentId) {
      throw new BadRequestError("Student ID is required for student first-login setup");
    }

    const isCurrentValid = await verifyPassword(
      input.currentPassword,
      user.passwordHash,
    );
    if (!isCurrentValid) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    const conflict = await authRepository.findUserConflict(
      user.id,
      input.username,
      input.studentId,
    );
    if (conflict) {
      if (conflict.username === input.username) {
        throw new ConflictError("Username is already taken");
      }
      throw new ConflictError("Student ID is already registered");
    }

    const newPasswordHash = await hashPassword(input.newPassword);
    const updatedUser = await authRepository.completeFirstLoginSetup(user.id, {
      username: input.username,
      passwordHash: newPasswordHash,
      ...(input.studentId !== undefined ? { studentId: input.studentId } : {}),
    });
    const tokens = await issueAuthTokens(updatedUser, ctx);

    await authRepository.createAuditLog({
      actorId: user.id,
      action: AuditAction.FIRST_LOGIN_COMPLETED,
      entityType: AuditEntityType.FIRST_LOGIN_SETUP,
      entityId: user.id,
      metadata: {
        previousUsername: user.username,
        newUsername: updatedUser.username,
      },
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return { user: toAuthUserDto(updatedUser), tokens };
  },
};
