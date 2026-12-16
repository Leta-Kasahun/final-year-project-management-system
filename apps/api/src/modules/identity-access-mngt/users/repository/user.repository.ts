import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";
import { prisma } from "../../../../lib/index.js";
import type { ListUsersQuery } from "../types/index.js";

export const userSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  studentId: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  firstLoginSetup: {
    select: {
      isCompleted: true,
      mustChangePassword: true,
    },
  },
} as const;

export const userRepository = {
  async findMany(query: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {
      ...(query.role !== undefined ? { role: query.role } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: "insensitive" } },
              { lastName: { contains: query.search, mode: "insensitive" } },
              { username: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
              { studentId: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;
    const sortBy = query.sortBy ?? "createdAt";
    const sortOrder = query.sortOrder ?? "desc";

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: query.limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id }, select: userSelect });
  },

  findByUsername(username: string) {
    return prisma.user.findUnique({ where: { username }, select: { id: true } });
  },

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, select: { id: true } });
  },

  createWithFirstLogin(data: {
    firstName: string;
    lastName: string;
    username: string;
    email?: string;
    passwordHash: string;
    role: UserRole;
    createdById: string;

  }) {
    return prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        username: data.username,
        passwordHash: data.passwordHash,
        role: data.role,
        createdById: data.createdById,
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.role === "STUDENT"
  ? { studentProfile: { create: {} } }
  : {}),
...(data.role === "ADVISOR"
  ? { advisorProfile: { create: {} } }
  : {}),
        firstLoginSetup: {
          create: {
            mustChangePassword: true,
            isCompleted: false,
          },
        },
      },
      select: userSelect,
    });
  },

  updateById(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data, select: userSelect });
  },
};
