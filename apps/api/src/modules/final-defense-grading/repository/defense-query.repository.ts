import {
  DefenseStatus,
  GradeStatus,
  TitleRoundStatus,
  UserRole,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import type {
  ListDefensesQuery,
  ListEligibleGroupsQuery,
} from "../schemas/index.js";
import {
  defenseDetailInclude,
  defenseGradeInclude,
  defenseSummaryInclude,
  eligibleGroupInclude,
} from "./defense.selects.js";

export const defenseQueryRepository = {
  async listEligibleGroups(query: ListEligibleGroupsQuery) {
    const where: Prisma.ProjectGroupWhereInput = {
      isActive: true,
      titleRounds: {
        some: {
          status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
        },
      },
      ...(query.cycleId ? { academicCycleId: query.cycleId } : {}),
      ...(query.onlyWithoutDefense
        ? {
            defenseRecords: {
              none: {
                status: { not: DefenseStatus.CANCELLED },
              },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              {
                titleRounds: {
                  some: {
                    decision: {
                      selectedTitle: {
                        title: { contains: query.search, mode: "insensitive" },
                      },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.projectGroup.findMany({
        where,
        include: eligibleGroupInclude,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.projectGroup.count({ where }),
    ]);

    return { items, total };
  },

  findProposalsForGroups(groupIds: readonly string[]) {
    if (groupIds.length === 0) {
      return Promise.resolve([]);
    }
    return prisma.proposal.findMany({
      where: { groupId: { in: [...groupIds] } },
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        groupId: true,
        status: true,
        submittedAt: true,
        currentVersion: {
          select: {
            versionNumber: true,
            fileName: true,
          },
        },
      },
    });
  },

  findLatestProposalForGroup(groupId: string) {
    return prisma.proposal.findFirst({
      where: { groupId },
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        currentVersion: {
          select: {
            versionNumber: true,
            fileName: true,
          },
        },
      },
    });
  },

  async listDefenses(query: ListDefensesQuery) {
    const where: Prisma.DefenseRecordWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.cycleId ? { academicCycleId: query.cycleId } : {}),
      ...(query.examinerId ? { examinerId: query.examinerId } : {}),
      ...(query.search
        ? {
            OR: [
              { group: { name: { contains: query.search, mode: "insensitive" } } },
              { venue: { contains: query.search, mode: "insensitive" } },
              {
                approvedTitle: {
                  title: { contains: query.search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const sortField = query.sortBy ?? "createdAt";
    const sortDir = query.sortOrder ?? "desc";

    const [items, total] = await Promise.all([
      prisma.defenseRecord.findMany({
        where,
        include: defenseSummaryInclude,
        orderBy: [{ [sortField]: sortDir }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.defenseRecord.count({ where }),
    ]);

    return { items, total };
  },

  findDefenseById(defenseId: string) {
    return prisma.defenseRecord.findUnique({
      where: { id: defenseId },
      include: defenseDetailInclude,
    });
  },

  findGroupForDefenseCreation(groupId: string) {
    return prisma.projectGroup.findUnique({
      where: { id: groupId },
      include: {
        members: {
          where: { leftAt: null },
          select: { studentId: true },
        },
        titleRounds: {
          where: { status: TitleRoundStatus.APPROVED_TITLE_SELECTED },
          take: 1,
          include: {
            decision: {
              select: { selectedTitleId: true },
            },
          },
        },
        defenseRecords: {
          where: { status: { not: DefenseStatus.CANCELLED } },
          select: { id: true, status: true },
        },
      },
    });
  },

  findExaminerUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });
  },

  listExaminerUsers() {
    return prisma.user.findMany({
      where: {
        role: UserRole.EXAMINER_COMMITTEE,
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        username: true,
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    });
  },

  findDefenseHistory(defenseId: string) {
    return prisma.defenseHistory.findMany({
      where: { defenseRecordId: defenseId },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true,
            studentId: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  findDefenseSrsDocument(defenseId: string) {
    return prisma.defenseRecord.findUnique({
      where: { id: defenseId },
      select: {
        id: true,
        group: {
          select: {
            documents: {
              where: { type: "SRS" as const },
              take: 1,
              select: {
                currentVersion: {
                  select: {
                    fileName: true,
                    filePath: true,
                    mimeType: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  },

  findContractGradesByDefenseId(defenseId: string) {
    return prisma.grade.findMany({
      where: { defenseRecordId: defenseId },
      include: {
        ...defenseGradeInclude,
        defenseRecord: {
          select: { approvedTitleId: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });
  },

  findSubmittedContractGrades(academicCycleId?: string) {
    return prisma.grade.findMany({
      where: {
        status: GradeStatus.SUBMITTED,
        ...(academicCycleId ? { academicCycleId } : {}),
      },
      include: {
        ...defenseGradeInclude,
        defenseRecord: {
          select: { approvedTitleId: true },
        },
      },
      orderBy: { submittedAt: "desc" },
    });
  },
};
