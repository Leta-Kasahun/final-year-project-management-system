import type { DocumentType } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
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

  findDocumentsByGroup(groupId: string) {
    return prisma.projectDocument.findMany({
      where: { groupId },
      include: projectDocumentInclude,
      orderBy: { createdAt: "asc" },
    });
  },

  findVersionById(versionId: string) {
    return prisma.documentVersion.findUnique({
      where: { id: versionId },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true, studentId: true } },
        document: { select: { groupId: true, type: true } },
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

  findApprovedProposalByGroup(groupId: string) {
    return prisma.proposal.findFirst({
      where: { groupId, status: "APPROVED" },
      select: { id: true, status: true },
    });
  },
};
