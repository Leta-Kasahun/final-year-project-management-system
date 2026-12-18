import { prisma } from "../../../lib/index.js";

const groupMemberUserSelect = {
  id: true,
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      studentId: true,
    },
  },
} as const;

export const projectGroupRepository = {
  create(data: { name: string; cycleId: string; studentIds: string[] }) {
    return prisma.$transaction(async (tx) => {
      const group = await tx.projectGroup.create({
        data: { name: data.name, academicCycleId: data.cycleId },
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
          academicCycle: true,
          members: {
            where: { leftAt: null },
            include: { student: { select: groupMemberUserSelect } },
          },
          advisorAssignments: {
            where: { endedAt: null },
            include: {
              advisor: {
                select: {
                  id: true,
                  user: {
                    select: { id: true, firstName: true, lastName: true },
                  },
                },
              },
            },
          },
        },
      });
    });
  },

  findById(id: string) {
    return prisma.projectGroup.findUnique({
      where: { id },
      include: {
        members: {
          where: { leftAt: null },
          include: { student: { select: groupMemberUserSelect } },
        },
        advisorAssignments: {
          where: { endedAt: null },
          include: {
            advisor: {
              select: {
                id: true,
                user: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
          },
        },
        academicCycle: true,
      },
    });
  },

  findActiveMember(groupId: string, studentId: string) {
    return prisma.groupMember.findFirst({
      where: { groupId, studentId, leftAt: null },
      select: { id: true },
    });
  },

  findMember(memberId: string) {
    return prisma.groupMember.findUnique({ where: { id: memberId } });
  },

  addMember(groupId: string, studentId: string, cycleId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectGroup"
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
        data: { groupId, studentId, academicCycleId: cycleId },
      });
    });
  },

  leaveMember(memberId: string, groupId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT "id" FROM "ProjectGroup"
        WHERE "id" = ${groupId}::uuid
        FOR UPDATE
      `;

      const count = await tx.groupMember.count({
        where: { groupId, leftAt: null },
      });
      if (count <= 3) return null;

      const result = await tx.groupMember.updateMany({
        where: { id: memberId, groupId, leftAt: null },
        data: { leftAt: new Date(), isLeader: false },
      });
      if (result.count === 0) return null;

      return tx.groupMember.findUniqueOrThrow({ where: { id: memberId } });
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

  list(filters: {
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
          include: { student: { select: groupMemberUserSelect } },
        },
        advisorAssignments: {
          where: { endedAt: null },
          include: {
            advisor: {
              select: {
                id: true,
                user: {
                  select: { id: true, firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },
};
