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

  register(studentId: string, cycleId: string) {
    return prisma.studentRegistration.create({
      data: { studentId, cycleId },
    });
  },
};
