import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type { ListProposalsQuery } from "../types/index.js";
import {
  proposalDetailInclude,
  proposalReviewInclude,
  proposalSummaryInclude,
  proposalVersionInclude,
} from "./proposal.selects.js";

export interface ProposalScopeFilter {
  groupIds?: string[];
  memberUserIds?: string[];
}

function buildScopeCondition(
  scope?: ProposalScopeFilter,
): Prisma.ProposalWhereInput | undefined {
  if (!scope) return undefined;
  const orConditions: Prisma.ProposalWhereInput[] = [];
  if (scope.groupIds && scope.groupIds.length > 0) {
    orConditions.push({ groupId: { in: scope.groupIds } });
  }
  if (scope.memberUserIds && scope.memberUserIds.length > 0) {
    orConditions.push({
      groupId: null,
      studentId: { in: scope.memberUserIds },
    });
  }
  return orConditions.length > 0 ? { OR: orConditions } : { id: "__none__" };
}

export const proposalQueryRepository = {
  async findActiveStudentGroup(userId: string) {
    const membership = await prisma.groupMember.findFirst({
      where: { leftAt: null, student: { userId }, group: { isActive: true } },
      include: {
        group: {
          include: {
            academicCycle: { select: { id: true, name: true } },
            members: {
              where: { leftAt: null },
              select: { isLeader: true, student: { select: { userId: true } } },
            },
          },
        },
      },
    });
    return membership ? { group: membership.group, isLeader: membership.isLeader } : null;
  },

  findApprovedTitleForGroup(groupId: string) {
    return prisma.titleSubmissionRound.findFirst({
      where: { groupId, status: "APPROVED_TITLE_SELECTED" },
      orderBy: { roundNumber: "desc" },
      include: {
        decision: {
          include: {
            selectedTitle: { select: { id: true, title: true, description: true } },
          },
        },
      },
    });
  },

  findProposalForGroup(groupId: string, memberUserIds: string[]) {
    return prisma.proposal.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { groupId },
          ...(memberUserIds.length > 0
            ? [{ groupId: null, studentId: { in: memberUserIds } }]
            : []),
        ],
      },
      orderBy: { submittedAt: "desc" },
      include: proposalSummaryInclude,
    });
  },

  async findAdvisorScope(advisorUserId: string): Promise<ProposalScopeFilter> {
    const assignments = await prisma.advisorAssignment.findMany({
      where: { endedAt: null, advisor: { userId: advisorUserId } },
      select: {
        groupId: true,
        group: {
          select: {
            members: {
              where: { leftAt: null },
              select: { student: { select: { userId: true } } },
            },
          },
        },
      },
    });
    return {
      groupIds: assignments.map((a) => a.groupId),
      memberUserIds: assignments.flatMap((a) =>
        a.group.members.map((m) => m.student.userId),
      ),
    };
  },

  async isAdvisorAssignedToGroup(
    advisorUserId: string,
    groupId: string | null,
    studentId: string,
  ): Promise<boolean> {
    if (groupId) {
      const match = await prisma.advisorAssignment.findFirst({
        where: { groupId, endedAt: null, advisor: { userId: advisorUserId } },
        select: { id: true },
      });
      return Boolean(match);
    }
    const match = await prisma.advisorAssignment.findFirst({
      where: {
        endedAt: null,
        advisor: { userId: advisorUserId },
        group: { members: { some: { leftAt: null, student: { userId: studentId } } } },
      },
      select: { id: true },
    });
    return Boolean(match);
  },

  async findMany(
    query: ListProposalsQuery,
    scope?: ProposalScopeFilter,
    includeDrafts = false,
  ) {
    const { page, limit, status, studentId, search, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;
    const andFilters: Prisma.ProposalWhereInput[] = [{ deletedAt: null }];

    if (!includeDrafts) andFilters.push({ status: { not: "DRAFT" } });
    const scopeWhere = buildScopeCondition(scope);
    if (scopeWhere) andFilters.push(scopeWhere);
    if (status) andFilters.push({ status });
    if (studentId) andFilters.push({ studentId });

    if (search) {
      const [matchingGroups, matchingTitles] = await Promise.all([
        prisma.projectGroup.findMany({
          where: { name: { contains: search, mode: "insensitive" } },
          select: { id: true },
        }),
        prisma.projectTitle.findMany({
          where: { title: { contains: search, mode: "insensitive" } },
          select: { id: true },
        }),
      ]);
      andFilters.push({
        OR: [
          { student: { firstName: { contains: search, mode: "insensitive" } } },
          { student: { lastName: { contains: search, mode: "insensitive" } } },
          { student: { username: { contains: search, mode: "insensitive" } } },
          { student: { studentId: { contains: search, mode: "insensitive" } } },
          ...(matchingGroups.length > 0
            ? [{ groupId: { in: matchingGroups.map((g) => g.id) } }]
            : []),
          ...(matchingTitles.length > 0
            ? [{ approvedTitleId: { in: matchingTitles.map((t) => t.id) } }]
            : []),
        ],
      });
    }

    const where: Prisma.ProposalWhereInput = { AND: andFilters };
    const [items, total] = await Promise.all([
      prisma.proposal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: proposalSummaryInclude,
      }),
      prisma.proposal.count({ where }),
    ]);

    return { items, total };
  },

  findById(id: string) {
    return prisma.proposal.findFirst({
      where: { id, deletedAt: null },
      include: proposalDetailInclude,
    });
  },

  findVersionWithProposal(versionId: string) {
    return prisma.proposalVersion.findUnique({
      where: { id: versionId },
      include: {
        proposal: {
          select: { id: true, groupId: true, studentId: true, status: true, deletedAt: true },
        },
      },
    });
  },

  getVersions(proposalId: string) {
    return prisma.proposalVersion.findMany({
      where: { proposalId },
      orderBy: { versionNumber: "asc" },
      include: proposalVersionInclude,
    });
  },

  getReviews(proposalId: string) {
    return prisma.proposalReview.findMany({
      where: { proposalId },
      orderBy: { reviewedAt: "desc" },
      include: proposalReviewInclude,
    });
  },

  getHistory(proposalId: string, versionIds: string[], reviewIds: string[]) {
    return prisma.auditLog.findMany({
      where: {
        OR: [
          { entityType: "Proposal", entityId: proposalId },
          ...(versionIds.length > 0
            ? [{ entityType: "ProposalVersion", entityId: { in: versionIds } }]
            : []),
          ...(reviewIds.length > 0
            ? [{ entityType: "ProposalReview", entityId: { in: reviewIds } }]
            : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: { id: true, firstName: true, lastName: true, username: true, role: true },
        },
      },
    });
  },

  async findContextMaps(
    proposals: Array<{ groupId: string | null; approvedTitleId: string | null }>,
  ) {
    const groupIds = [
      ...new Set(proposals.map((p) => p.groupId).filter((v): v is string => Boolean(v))),
    ];
    const titleIds = [
      ...new Set(
        proposals.map((p) => p.approvedTitleId).filter((v): v is string => Boolean(v)),
      ),
    ];
    const [groups, titles] = await Promise.all([
      groupIds.length > 0
        ? prisma.projectGroup.findMany({
            where: { id: { in: groupIds } },
            select: { id: true, name: true, academicCycle: { select: { name: true } } },
          })
        : [],
      titleIds.length > 0
        ? prisma.projectTitle.findMany({
            where: { id: { in: titleIds } },
            select: { id: true, title: true },
          })
        : [],
    ]);
    return {
      groupMap: new Map(
        groups.map((g) => [
          g.id,
          { id: g.id, name: g.name, academicCycleName: g.academicCycle.name },
        ]),
      ),
      titleMap: new Map(titles.map((t) => [t.id, { id: t.id, title: t.title }])),
    };
  },
};
