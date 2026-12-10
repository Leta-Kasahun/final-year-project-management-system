import type { Prisma } from "../../../../generated/prisma/client.js";
import { prisma } from "../../../../lib/index.js";

export const authUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  studentId: true,
  passwordHash: true,
  role: true,
  isActive: true,
  firstLoginSetup: {
    select: {
      isCompleted: true,
      mustChangePassword: true,
    },
  },
} as const;

export const authRepository = {
  findUserByIdentifier(identifier: string) {
    return prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { email: identifier }, { studentId: identifier }],
      },
      select: authUserSelect,
    });
  },

  findUserById(id: string) {
    return prisma.user.findUnique({ where: { id }, select: authUserSelect });
  },

  findUserConflict(excludeUserId: string, username: string, studentId?: string) {
    const orConditions: Prisma.UserWhereInput[] = [{ username }];
    if (studentId !== undefined) {
      orConditions.push({ studentId });
    }
    return prisma.user.findFirst({
      where: { id: { not: excludeUserId }, OR: orConditions },
      select: { id: true, username: true, studentId: true },
    });
  },

  updatePasswordAndRevokeTokens(userId: string, passwordHash: string) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
        select: authUserSelect,
      });
      await tx.firstLoginSetup.updateMany({
        where: { userId },
        data: { mustChangePassword: false },
      });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return user;
    });
  },

  completeFirstLoginSetup(
    userId: string,
    data: { username: string; studentId?: string; passwordHash: string },
  ) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          username: data.username,
          passwordHash: data.passwordHash,
          ...(data.studentId !== undefined ? { studentId: data.studentId } : {}),
        },
        select: authUserSelect,
      });
      await tx.firstLoginSetup.update({
        where: { userId },
        data: {
          mustChangePassword: false,
          isCompleted: true,
          completedAt: new Date(),
        },
      });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return user;
    });
  },

  createRefreshToken(data: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress: string | null;
    userAgent: string | null;
  }) {
    return prisma.refreshToken.create({ data });
  },

  findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: authUserSelect } },
    });
  },

  revokeRefreshToken(id: string) {
    return prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date(), lastUsedAt: new Date() },
    });
  },

  revokeRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date(), lastUsedAt: new Date() },
    });
  },

  createAuditLog(data: {
    actorId: string | null;
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Prisma.InputJsonValue;
    ipAddress: string | null;
    userAgent: string | null;
  }) {
    return prisma.auditLog.create({
      data: {
        actorId: data.actorId,
        action: data.action,
        entityType: data.entityType,
        ...(data.entityId !== undefined ? { entityId: data.entityId } : {}),
        ...(data.metadata !== undefined ? { metadata: data.metadata } : {}),
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  },
};
