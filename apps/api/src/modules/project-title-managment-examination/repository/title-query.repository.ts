import { TitleRoundStatus, type Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import type {
  ListTitleRoundsQuery,
  TitleMonitoringQuery,
} from "../schemas/index.js";
import { monitoringGroupInclude, titleRoundInclude } from "./title.selects.js";

export const titleQueryRepository = {
  findActiveStudentGroup(userId: string, groupId?: string) {
    return prisma.projectGroup.findFirst({
      where: {
        ...(groupId ? { id: groupId } : {}),
        isActive: true,
        members: {
          some: {
            leftAt: null,
            student: { userId },
          },
        },
      },
      include: {
        academicCycle: { select: { id: true, name: true } },
        members: {
          where: { leftAt: null },
          select: {
            isLeader: true,
            student: { select: { userId: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  findGroupMembershipAndAdvisor(groupId: string) {
    return prisma.projectGroup.findUnique({
      where: { id: groupId },
      include: {
        academicCycle: { select: { id: true, name: true } },
        members: {
          where: { leftAt: null },
          select: { student: { select: { userId: true } }, isLeader: true },
        },
        advisorAssignments: {
          where: { endedAt: null },
          select: { advisor: { select: { userId: true } } },
        },
      },
    });
  },

  findRoundsByGroup(groupId: string) {
    return prisma.titleSubmissionRound.findMany({
      where: { groupId },
      include: titleRoundInclude,
      orderBy: { roundNumber: "desc" },
    });
  },

  findRoundById(roundId: string) {
    return prisma.titleSubmissionRound.findUnique({
      where: { id: roundId },
      include: titleRoundInclude,
    });
  },

  findApprovedRoundForGroup(groupId: string) {
    return prisma.titleSubmissionRound.findFirst({
      where: {
        groupId,
        status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
      },
      include: titleRoundInclude,
    });
  },

  findTitleWithContextById(titleId: string) {
    return prisma.projectTitle.findUnique({
      where: { id: titleId },
      include: {
        round: {
          include: {
            group: {
              include: {
                members: {
                  where: { leftAt: null },
                  select: { student: { select: { userId: true } } },
                },
                advisorAssignments: {
                  where: { endedAt: null },
                  select: { advisor: { select: { userId: true } } },
                },
              },
            },
          },
        },
      },
    });
  },

  async listExaminerRounds(query: ListTitleRoundsQuery) {
    const where: Prisma.TitleSubmissionRoundWhereInput = {
      status: query.status ? query.status : { not: TitleRoundStatus.DRAFT },
      ...(query.cycleId ? { group: { academicCycleId: query.cycleId } } : {}),
      ...(query.search
        ? {
            OR: [
              { group: { name: { contains: query.search, mode: "insensitive" } } },
              {
                titles: {
                  some: {
                    title: { contains: query.search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const sortField = query.sortBy ?? "submittedAt";
    const sortDir = query.sortOrder ?? "desc";

    const [items, total] = await Promise.all([
      prisma.titleSubmissionRound.findMany({
        where,
        include: titleRoundInclude,
        orderBy: [{ [sortField]: sortDir }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.titleSubmissionRound.count({ where }),
    ]);

    return { items, total };
  },

  async listGroupMonitoring(query: TitleMonitoringQuery) {
    const statusFilter: Prisma.ProjectGroupWhereInput = !query.status
      ? {}
      : query.status === "NOT_STARTED"
        ? { titleRounds: { none: {} } }
        : { titleRounds: { some: { status: query.status } } };

    const where: Prisma.ProjectGroupWhereInput = {
      ...(query.cycleId ? { academicCycleId: query.cycleId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              {
                titleRounds: {
                  some: {
                    titles: {
                      some: { title: { contains: query.search, mode: "insensitive" } },
                    },
                  },
                },
              },
            ],
          }
        : {}),
      ...statusFilter,
    };

    const [items, total] = await Promise.all([
      prisma.projectGroup.findMany({
        where,
        include: monitoringGroupInclude,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.projectGroup.count({ where }),
    ]);

    return { items, total };
  },
};
