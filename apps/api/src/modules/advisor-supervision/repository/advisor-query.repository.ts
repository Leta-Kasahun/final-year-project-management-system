import { prisma } from "../../../lib/prisma.js";
import type { ListAdvisorFeedbackQuery } from "../schemas/index.js";
import {
  supervisionEvaluationSelect,
  supervisionFeedbackSelect,
  supervisionGroupSummarySelect,
  supervisionProposalSelect,
  supervisionTaskSelect,
} from "./supervision.selects.js";

export const advisorQueryRepository = {
  findAdvisorByUserId(userId: string) {
    return prisma.advisor.findUnique({
      where: { userId },
      select: { id: true, userId: true },
    });
  },

  findAdvisorById(advisorId: string) {
    return prisma.advisor.findUnique({
      where: { id: advisorId },
      select: {
        id: true,
        userId: true,
        user: {
          select: { id: true, firstName: true, lastName: true, username: true },
        },
      },
    });
  },

  findAssignedGroups(advisorId: string) {
    return prisma.projectGroup.findMany({
      where: {
        advisorAssignments: {
          some: { endedAt: null, advisorId },
        },
      },
      orderBy: { name: "asc" },
      select: supervisionGroupSummarySelect,
    });
  },

  findAssignedGroup(advisorId: string, groupId: string) {
    return prisma.projectGroup.findFirst({
      where: {
        id: groupId,
        advisorAssignments: {
          some: { endedAt: null, advisorId },
        },
      },
      select: supervisionGroupSummarySelect,
    });
  },

  findGroupById(groupId: string) {
    return prisma.projectGroup.findUnique({
      where: { id: groupId },
      select: supervisionGroupSummarySelect,
    });
  },

  findProposalsForGroups(
    groupIds: readonly string[],
    memberUserIds: readonly string[],
  ) {
    if (groupIds.length === 0) {
      return Promise.resolve([]);
    }

    return prisma.proposal.findMany({
      where: {
        OR: [
          { groupId: { in: [...groupIds] } },
          ...(memberUserIds.length > 0
            ? [{ studentId: { in: [...memberUserIds] } }]
            : []),
        ],
      },
      orderBy: { submittedAt: "desc" },
      select: supervisionProposalSelect,
    });
  },

  findTasksForGroup(groupId: string) {
    return prisma.task.findMany({
      where: { groupId },
      orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
      select: supervisionTaskSelect,
    });
  },

  findEvaluationsForGroup(groupId: string) {
    return prisma.studentEvaluation.findMany({
      where: { groupId },
      orderBy: { createdAt: "desc" },
      select: supervisionEvaluationSelect,
    });
  },

  findFeedbackForGroup(groupId: string) {
    return prisma.advisorFeedback.findMany({
      where: { groupId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: supervisionFeedbackSelect,
    });
  },

  listFeedback(query: ListAdvisorFeedbackQuery, advisorId?: string) {
    return prisma.advisorFeedback.findMany({
      where: {
        ...(advisorId ? { advisorId } : {}),
        ...(query.groupId ? { groupId: query.groupId } : {}),
        ...(query.studentId ? { studentId: query.studentId } : {}),
        ...(query.weeklyReportId
          ? { weeklyReportId: query.weeklyReportId }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: supervisionFeedbackSelect,
    });
  },
};
