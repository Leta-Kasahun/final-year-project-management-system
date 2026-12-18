import type { DocumentStatus, UserRole } from "../../../generated/prisma/client.js";
import type {
  ProjectDocumentRecord,
  RepositoryReferenceRecord,
} from "../repository/index.js";
import type {
  DocumentHistoryEventDto,
  DocumentUserSummaryDto,
  DocumentVersionDto,
  ProjectDocumentDto,
  RepositoryReferenceDto,
  WorkspaceListItemDto,
} from "../types/index.js";

function toUserSummary(user: {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}): DocumentUserSummaryDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    studentId: user.studentId,
  };
}

function toDocumentVersionDto(
  version: ProjectDocumentRecord["versions"][number],
): DocumentVersionDto {
  return {
    id: version.id,
    documentId: version.documentId,
    versionNumber: version.versionNumber,
    fileName: version.fileName,
    mimeType: version.mimeType,
    fileSizeBytes: version.fileSizeBytes,
    note: version.note,
    uploadedBy: toUserSummary(version.uploadedBy),
    uploadedAt: version.uploadedAt.toISOString(),
  };
}

export function toProjectDocumentDto(
  record: ProjectDocumentRecord,
): ProjectDocumentDto {
  return {
    id: record.id,
    groupId: record.groupId,
    type: record.type,
    status: record.status,
    currentVersionId: record.currentVersionId,
    submittedAt: record.submittedAt ? record.submittedAt.toISOString() : null,
    currentVersion: record.currentVersion
      ? toDocumentVersionDto(record.currentVersion)
      : null,
    versions: record.versions.map(toDocumentVersionDto),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toRepositoryReferenceDto(
  record: RepositoryReferenceRecord,
): RepositoryReferenceDto {
  return {
    id: record.id,
    groupId: record.groupId,
    url: record.url,
    isValidated: record.isValidated,
    registeredBy: toUserSummary(record.registeredBy),
    registeredAt: record.registeredAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function toWorkspaceListItemDto(record: {
  id: string;
  name: string;
  academicCycle: { name: string };
  titleRounds: Array<{
    decision: { selectedTitle: { title: string } | null } | null;
  }>;
  documents: Array<{
    status: DocumentStatus;
    submittedAt: Date | null;
    currentVersion: { id: string; fileName: string } | null;
    _count: { versions: number };
  }>;
  repositoryReference: { id: string; url: string } | null;
}): WorkspaceListItemDto {
  const srs = record.documents[0] ?? null;
  const srsStatus =
    srs && srs.status !== "DRAFT"
      ? (srs.status as Exclude<DocumentStatus, "DRAFT">)
      : null;

  return {
    groupId: record.id,
    groupName: record.name,
    academicCycleName: record.academicCycle.name,
    approvedTitle: record.titleRounds[0]?.decision?.selectedTitle?.title ?? null,
    srsStatus,
    srsVersionCount: srs?._count.versions ?? 0,
    srsSubmittedAt: srs?.submittedAt ? srs.submittedAt.toISOString() : null,
    currentVersionId: srs?.currentVersion?.id ?? null,
    currentFileName: srs?.currentVersion?.fileName ?? null,
    hasRepository: Boolean(record.repositoryReference),
    repositoryUrl: record.repositoryReference?.url ?? null,
  };
}

export function toDocumentHistoryEventDto(record: {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: Date;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    role: UserRole;
  } | null;
}): DocumentHistoryEventDto {
  const meta =
    record.metadata && typeof record.metadata === "object"
      ? (record.metadata as Record<string, unknown>)
      : {};

  return {
    id: record.id,
    action: record.action,
    entityType: record.entityType,
    entityId: record.entityId,
    comment: typeof meta.comment === "string" ? meta.comment : null,
    status: typeof meta.status === "string" ? meta.status : null,
    actor: record.actor,
    createdAt: record.createdAt.toISOString(),
  };
}
