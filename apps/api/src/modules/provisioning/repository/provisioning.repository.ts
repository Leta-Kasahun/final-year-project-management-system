import type { Prisma } from "../../../generated/prisma/client.js";
import { UserRole } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";

const studentSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  studentId: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

export const provisioningRepository = {
  findExistingByUniqueFields(data: {
    username?: string;
    studentId?: string;
    email?: string;
  }) {
    const orConditions: Prisma.UserWhereInput[] = [];
    if (data.username) orConditions.push({ username: data.username });
    if (data.studentId) orConditions.push({ studentId: data.studentId });
    if (data.email) orConditions.push({ email: data.email });

    if (orConditions.length === 0) return Promise.resolve(null);

    return prisma.user.findFirst({
      where: { OR: orConditions },
      select: { id: true, username: true, studentId: true, email: true },
    });
  },

  createStudent(data: {
    firstName: string;
    lastName: string;
    username: string;
    studentId?: string;
    email?: string;
    passwordHash: string;
    createdById: string;
  }) {
    return prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        username: data.username,
        passwordHash: data.passwordHash,
        role: UserRole.STUDENT,
        createdById: data.createdById,
        ...(data.studentId !== undefined ? { studentId: data.studentId } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        firstLoginSetup: {
          create: {
            mustChangePassword: true,
            isCompleted: false,
          },
        },
      },
      select: studentSelect,
    });
  },

  createAuditLog(data: {
    actorId: string;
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
