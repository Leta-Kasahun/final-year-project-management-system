import type { Prisma } from "../../../../generated/prisma/client.js";
import { prisma } from "../../../../lib/index.js";
import { userSelect } from "./user.repository.js";

export const userSecurityRepository = {
  updateStatusAndRevokeTokens(id: string, isActive: boolean) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { isActive },
        select: userSelect,
      });
      if (!isActive) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return user;
    });
  },

  resetPasswordAndRevokeTokens(id: string, passwordHash: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: { passwordHash },
        select: userSelect,
      });
      await tx.firstLoginSetup.upsert({
        where: { userId: id },
        update: { mustChangePassword: true },
        create: { userId: id, mustChangePassword: true, isCompleted: true },
      });
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return user;
    });
  },

  createAuditLog(data: {
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Prisma.InputJsonValue;
    ipAddress: string | null;
    userAgent: string | null;
  }) {
    return prisma.auditLog.create({
      data: {
        actorId: data.actorId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        ...(data.metadata !== undefined ? { metadata: data.metadata } : {}),
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  },
};
