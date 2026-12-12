import { prisma } from "../../../lib/index.js";

export const advisorAssignmentRepository = {
  findAdvisor(userId: string) {
    return prisma.advisor.findUnique({ where: { userId } });
  },

  assign(groupId: string, advisorId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.advisorAssignment.updateMany({
        where: { groupId, endedAt: null },
        data: { endedAt: new Date() },
      });

      return tx.advisorAssignment.create({
        data: { groupId, advisorId },
      });
    });
  },
};
