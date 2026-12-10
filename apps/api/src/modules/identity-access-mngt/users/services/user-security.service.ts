import { UserRole } from "../../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  generateTemporaryPassword,
  hashPassword,
} from "../../../../shared/index.js";
import { userRepository, userSecurityRepository } from "../repository/index.js";
import type { UserRequestContext } from "../types/index.js";
import { toUserDto } from "./user.mapper.js";

export const userSecurityService = {
  async updateUserStatus(id: string, isActive: boolean, ctx: UserRequestContext) {
    if (id === ctx.actorId && !isActive) {
      throw new BadRequestError("You cannot deactivate your own account");
    }
    const existing = await userRepository.findById(id);
    if (!existing) throw new NotFoundError("User not found");

    const updated = await userSecurityRepository.updateStatusAndRevokeTokens(
      id,
      isActive,
    );

    await userSecurityRepository.createAuditLog({
      actorId: ctx.actorId,
      action: isActive ? AuditAction.USER_ACTIVATED : AuditAction.USER_DEACTIVATED,
      entityType: AuditEntityType.USER,
      entityId: id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return toUserDto(updated);
  },

  async resetUserPassword(id: string, ctx: UserRequestContext) {
    const existing = await userRepository.findById(id);
    if (!existing) throw new NotFoundError("User not found");

    if (
      ctx.actorRole === UserRole.DEPARTMENT_HEAD &&
      existing.role !== UserRole.STUDENT
    ) {
      throw new ForbiddenError("Department Head can only reset student passwords");
    }

    const temporaryPassword = generateTemporaryPassword(existing.username);
    const passwordHash = await hashPassword(temporaryPassword);
    const updated = await userSecurityRepository.resetPasswordAndRevokeTokens(
      id,
      passwordHash,
    );

    await userSecurityRepository.createAuditLog({
      actorId: ctx.actorId,
      action: AuditAction.PASSWORD_RESET_BY_ADMIN,
      entityType: AuditEntityType.USER,
      entityId: id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return {
      user: toUserDto(updated),
      credentials: { username: updated.username, temporaryPassword },
    };
  },
};
