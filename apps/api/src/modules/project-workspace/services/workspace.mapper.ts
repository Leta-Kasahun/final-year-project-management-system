import type {
  ProjectDocumentRecord,
  RepositoryReferenceRecord,
} from "../repository/index.js";
import type {
  DocumentUserSummaryDto,
  DocumentVersionDto,
  ProjectDocumentDto,
  RepositoryReferenceDto,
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
