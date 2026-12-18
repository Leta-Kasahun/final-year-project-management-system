import { prisma } from "../../../lib/index.js";

export const studentRegistrationRepository = {
  findStudentProfiles(userIds: string[]) {
    return prisma.student.findMany({
      where: { userId: { in: userIds } },
      select: { id: true, userId: true },
    });
  },

  find(studentId: string, cycleId: string) {
    return prisma.studentRegistration.findUnique({
      where: { studentId_cycleId: { studentId, cycleId } },
    });
  },

  listByCycle(cycleId: string) {
    return prisma.studentRegistration.findMany({
      where: { cycleId },
      orderBy: { registeredAt: "desc" },
      select: {
        id: true,
        cycleId: true,
        registeredAt: true,
        student: {
          select: {
            id: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                studentId: true,
              },
            },
            memberships: {
              where: {
                leftAt: null,
                group: { isActive: true },
              },
              select: {
                groupId: true,
              },
            },
          },
        },
      },
    });
  },

  register(studentId: string, cycleId: string) {
    return prisma.studentRegistration.create({
      data: { studentId, cycleId },
    });
  },
};
