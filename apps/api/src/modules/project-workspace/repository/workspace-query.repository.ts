import { TitleRoundStatus, type DocumentType, type Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import type { ListWorkspacesQueryInput } from "../schemas/index.js";
import {
  projectDocumentInclude,
  repositoryReferenceInclude,
} from "./workspace.selects.js";

export const workspaceQueryRepository = {
  findDocumentByGroupAndType(groupId: string, type: DocumentType) {
    return prisma.projectDocument.findUnique({
      where: { groupId_type: { groupId, type } },
      include: projectDocumentInclude,
    });
  },

  findDocumentsByGroup(groupId: string, includeDrafts = false) {
    return prisma.projectDocument.findMany({
      where: {
        groupId,
        ...(includeDrafts ? {} : { status: { not: "DRAFT" } }),
      },
      include: projectDocumentInclude,
      orderBy: { createdAt: "asc" },
    });
  },

  findVersionById(versionId: string) {
    return prisma.documentVersion.findUnique({
      where: { id: versionId },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true, studentId: true } },
        document: { select: { groupId: true, type: true, status: true } },
      },
    });
  },

  findRepositoryByGroup(groupId: string) {
    return prisma.repositoryReference.findUnique({
      where: { groupId },
      include: repositoryReferenceInclude,
    });
  },

  findActiveGroup(groupId: string) {
    return prisma.projectGroup.findUnique({
      where: { id: groupId },
      include: {
        academicCycle: { select: { id: true, name: true } },
        members: {
          where: { leftAt: null },
          select: {
            isLeader: true,
            student: { select: { userId: true } },
          },
        },
        advisorAssignments: {
          where: { endedAt: null },
          select: { advisor: { select: { userId: true } } },
        },
      },
    });
  },

  async findActiveStudentGroup(userId: string) {
    const membership = await prisma.groupMember.findFirst({
      where: {
        leftAt: null,
        student: { userId },
        group: { isActive: true },
      },
      select: {
        groupId: true,
        isLeader: true,
      },
    });
    return membership;
  },

  findApprovedProposalByGroup(groupId: string) {
    return prisma.proposal.findFirst({
      where: { groupId, status: "APPROVED", deletedAt: null },
      select: { id: true, status: true },
    });
  },

  async listWorkspaces(
    query: ListWorkspacesQueryInput,
    advisorUserId?: string,
  ) {
    const andFilters: Prisma.ProjectGroupWhereInput[] = [{ isActive: true }];

    if (advisorUserId) {
      andFilters.push({
        advisorAssignments: {
          some: { endedAt: null, advisor: { userId: advisorUserId } },
        },
      });
    }

    if (query.srsStatus === "NONE") {
      andFilters.push({
        documents: { none: { type: "SRS", status: { not: "DRAFT" } } },
      });
    } else if (query.srsStatus) {
      andFilters.push({
        documents: { some: { type: "SRS", status: query.srsStatus } },
      });
    }

    if (query.repoStatus === "REGISTERED") {
      andFilters.push({ repositoryReference: { isNot: null } });
    } else if (query.repoStatus === "NOT_REGISTERED") {
      andFilters.push({ repositoryReference: null });
    }

    if (query.search) {
      andFilters.push({
        OR: [
          { name: { contains: query.search, mode: "insensitive" } },
          {
            academicCycle: {
              name: { contains: query.search, mode: "insensitive" },
            },
          },
          {
            titleRounds: {
              some: {
                status: TitleRoundStatus.APPROVED_TITLE_SELECTED,
                decision: {
                  selectedTitle: {
                    title: { contains: query.search, mode: "insensitive" },
                  },
                },
              },
            },
          },
        ],
      });
    }

    const where: Prisma.ProjectGroupWhereInput = { AND: andFilters };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.projectGroup.findMany({
        where,
        skip,
        take: query.limit,
        orderBy:
          query.sortBy === "name"
            ? { name: query.sortOrder }
            : { updatedAt: query.sortOrder },
        select: {
          id: true,
          name: true,
          academicCycle: { select: { name: true } },
          titleRounds: {
            where: { status: TitleRoundStatus.APPROVED_TITLE_SELECTED },
            orderBy: { roundNumber: "desc" },
            take: 1,
            select: {
              decision: {
                select: { selectedTitle: { select: { title: true } } },
              },
            },
          },
          documents: {
            where: { type: "SRS", status: { not: "DRAFT" } },
            take: 1,
            select: {
              status: true,
              submittedAt: true,
              currentVersion: {
                select: { id: true, fileName: true },
              },
              _count: { select: { versions: true } },
            },
          },
          repositoryReference: {
            select: { id: true, url: true },
          },
        },
      }),
      prisma.projectGroup.count({ where }),
    ]);

    return { items, total };
  },

  getWorkspaceHistory(
    groupId: string,
    documentId: string | null,
    versionIds: string[],
    repositoryId: string | null,
  ) {
    const orFilters: Prisma.AuditLogWhereInput[] = [
      { entityType: "ProjectDocument", entityId: groupId },
    ];
    if (documentId) {
      orFilters.push({ entityType: "ProjectDocument", entityId: documentId });
    }
    if (versionIds.length > 0) {
      orFilters.push({
        entityType: "DocumentVersion",
        entityId: { in: versionIds },
      });
    }
    if (repositoryId) {
      orFilters.push({
        entityType: "RepositoryReference",
        entityId: repositoryId,
      });
    }

    return prisma.auditLog.findMany({
      where: { OR: orFilters },
      orderBy: { createdAt: "desc" },
      include: {
        actor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });
  },
};
