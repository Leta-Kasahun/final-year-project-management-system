import type { Prisma } from "../../../generated/prisma/client.js";

export const documentUserSummarySelect = {
  id: true,
  firstName: true,
  lastName: true,
  studentId: true,
} satisfies Prisma.UserSelect;

export const documentVersionInclude = {
  uploadedBy: { select: documentUserSummarySelect },
} satisfies Prisma.DocumentVersionInclude;

export const projectDocumentInclude = {
  group: {
    select: {
      id: true,
      name: true,
      isActive: true,
      academicCycle: { select: { id: true, name: true } },
    },
  },
  currentVersion: {
    include: { uploadedBy: { select: documentUserSummarySelect } },
  },
  versions: {
    orderBy: { versionNumber: "desc" as const },
    include: { uploadedBy: { select: documentUserSummarySelect } },
  },
} satisfies Prisma.ProjectDocumentInclude;

export const repositoryReferenceInclude = {
  registeredBy: { select: documentUserSummarySelect },
} satisfies Prisma.RepositoryReferenceInclude;

export type ProjectDocumentRecord = Prisma.ProjectDocumentGetPayload<{
  include: typeof projectDocumentInclude;
}>;

export type RepositoryReferenceRecord = Prisma.RepositoryReferenceGetPayload<{
  include: typeof repositoryReferenceInclude;
}>;
