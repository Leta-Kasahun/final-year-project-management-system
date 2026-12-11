import { prisma } from "../../../lib/index.js";

export const academicRepository = {
  createCycle(data: { name: string; startDate: Date; endDate: Date }) {
    return prisma.academicCycle.create({ data });
  },

  findCycleByName(name: string) {
    return prisma.academicCycle.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
  },

  findCycleById(id: string) {
    return prisma.academicCycle.findUnique({
      where: { id },
      select: { id: true },
    });
  },

  listCycles() {
    return prisma.academicCycle.findMany({
      orderBy: { startDate: "desc" },
    });
  },

  findStudentProfiles(userIds: string[]) {
    return prisma.student.findMany({
      where: { userId: { in: userIds } },
      select: { id: true, userId: true },
    });
  },

  findRegistration(studentId: string, cycleId: string) {
    return prisma.studentRegistration.findUnique({
      where: { studentId_cycleId: { studentId, cycleId } },
    });
  },

  findActiveMember(groupId: string, studentId: string) {
    return prisma.groupMember.findFirst({
      where: { groupId, studentId, leftAt: null },
      select: { id: true },
    });
  },

  registerStudent(studentId: string, cycleId: string) {
    return prisma.studentRegistration.create({
      data: { studentId, cycleId },
    });
  },

  createGroup(data: {
    name: string;
    cycleId: string;
    studentIds: string[];
  }) {
    return prisma.$transaction(async (tx) => {
      const group = await tx.projectGroup.create({
        data: {
          name: data.name,
          academicCycleId: data.cycleId,
        },
      });

      await tx.groupMember.createMany({
        data: data.studentIds.map((studentId) => ({
          groupId: group.id,
          studentId,
          academicCycleId: data.cycleId,
        })),
      });

      return tx.projectGroup.findUniqueOrThrow({
        where: { id: group.id },
        include: {
          members: {
            where: { leftAt: null },
            include: { student: {
  select: {
    id: true,
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentId: true,
      },
    },
  },
} },
          },
        },
      });
    });
  },

  findGroup(id: string) {
    return prisma.projectGroup.findUnique({
      where: { id },
      include: {
        members: {
          where: { leftAt: null },
          include: { student: {
  select: {
    id: true,
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentId: true,
      },
    },
  },
} },
        },
        advisorAssignments: {
          where: { endedAt: null },
          include: { advisor: {
  select: {
    id: true,
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    },
  },
}},
        },
        academicCycle: true,
      },
    });
  },

  countActiveMembers(groupId: string) {
    return prisma.groupMember.count({
      where: { groupId, leftAt: null },
    });
  },

 
  addMember(groupId: string, studentId: string, cycleId: string) {
    return prisma.$transaction(async (tx) => {
      // Lock this group until the transaction finishes.
      await tx.$queryRaw`
        SELECT "id"
        FROM "ProjectGroup"
        WHERE "id" = ${groupId}::uuid
        FOR UPDATE
      `;

      const existing = await tx.groupMember.findFirst({
        where: { groupId, studentId, leftAt: null },
        select: { id: true },
      });
      if (existing) return { status: "duplicate" as const };

      const count = await tx.groupMember.count({
        where: { groupId, leftAt: null },
      });

      if (count >= 5) return null;

      return tx.groupMember.create({
        data: {
          groupId,
          studentId,
          academicCycleId: cycleId,
        },
      });
    });
  },


  findMember(memberId: string) {
    return prisma.groupMember.findUnique({
      where: { id: memberId },
    });
  },

 
  leaveMember(memberId: string, groupId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id"
        FROM "ProjectGroup"
        WHERE "id" = ${groupId}::uuid
        FOR UPDATE
      `;

      const count = await tx.groupMember.count({
        where: { groupId, leftAt: null },
      });

      if (count <= 3) return null;

      const result = await tx.groupMember.updateMany({
        where: {
          id: memberId,
          groupId,
          leftAt: null,
        },
        data: {
          leftAt: new Date(),
          isLeader: false,
        },
      });

      if (result.count === 0) return null;

      return tx.groupMember.findUniqueOrThrow({
        where: { id: memberId },
      });
    });
  },


  setLeader(groupId: string, memberId: string, cycleId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.groupMember.updateMany({
        where: { groupId, academicCycleId: cycleId, leftAt: null },
        data: { isLeader: false },
      });

      return tx.groupMember.update({
        where: { id: memberId },
        data: { isLeader: true },
      });
    });
  },

  findAdvisor(userId: string) {
    return prisma.advisor.findUnique({ where: { userId } });
  },

  assignAdvisor(groupId: string, advisorId: string) {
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

  listGroups(filters: {
    cycleId?: string;
    studentUserId?: string;
    advisorUserId?: string;
  }) {
    return prisma.projectGroup.findMany({
      where: {
        ...(filters.cycleId
          ? { academicCycleId: filters.cycleId }
          : {}),
        ...(filters.studentUserId
          ? {
              members: {
                some: {
                  leftAt: null,
                  student: { userId: filters.studentUserId },
                },
              },
            }
          : {}),
        ...(filters.advisorUserId
          ? {
              advisorAssignments: {
                some: {
                  endedAt: null,
                  advisor: { userId: filters.advisorUserId },
                },
              },
            }
          : {}),
      },
      include: {
        academicCycle: true,
        members: {
          where: { leftAt: null },
          include: {student: {
  select: {
    id: true,
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
        studentId: true,
      },
    },
  },
} },
        },
        advisorAssignments: {
          where: { endedAt: null },
          include: { advisor: {
  select: {
    id: true,
    user: {
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    },
  },
} },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },
};