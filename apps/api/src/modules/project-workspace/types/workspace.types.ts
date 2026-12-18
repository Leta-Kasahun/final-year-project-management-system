import type {
  DocumentStatus,
  DocumentType,
  UserRole,
} from "../../../generated/prisma/client.js";

export interface WorkspaceRequestContext {
  readonly actorId: string;
  readonly actorRole: UserRole;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

export interface DocumentUserSummaryDto {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly studentId: string | null;
}

export interface DocumentVersionDto {
  readonly id: string;
  readonly documentId: string;
  readonly versionNumber: number;
  readonly fileName: string;
  readonly mimeType: string;
  readonly fileSizeBytes: number;
  readonly note: string | null;
  readonly uploadedBy: DocumentUserSummaryDto;
  readonly uploadedAt: string;
}

export interface ProjectDocumentDto {
  readonly id: string;
  readonly groupId: string;
  readonly type: DocumentType;
  readonly status: DocumentStatus;
  readonly currentVersionId: string | null;
  readonly submittedAt: string | null;
  readonly currentVersion: DocumentVersionDto | null;
  readonly versions: readonly DocumentVersionDto[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RepositoryReferenceDto {
  readonly id: string;
  readonly groupId: string;
  readonly url: string;
  readonly isValidated: boolean;
  readonly registeredBy: DocumentUserSummaryDto;
  readonly registeredAt: string;
  readonly updatedAt: string;
}

export interface GroupWorkspaceDto {
  readonly groupId: string;
  readonly groupName: string;
  readonly academicCycleName?: string;
  readonly isLeader: boolean;
  readonly canUpload: boolean;
  readonly hasApprovedProposal: boolean;
  readonly lockReason: string | null;
  readonly documents: readonly ProjectDocumentDto[];
  readonly repositoryReference: RepositoryReferenceDto | null;
}

export interface WorkspaceListItemDto {
  readonly groupId: string;
  readonly groupName: string;
  readonly academicCycleName: string;
  readonly approvedTitle: string | null;
  readonly srsStatus: Exclude<DocumentStatus, "DRAFT"> | null;
  readonly srsVersionCount: number;
  readonly srsSubmittedAt: string | null;
  readonly currentVersionId: string | null;
  readonly currentFileName: string | null;
  readonly hasRepository: boolean;
  readonly repositoryUrl: string | null;
}

export interface ListWorkspacesResult {
  readonly items: readonly WorkspaceListItemDto[];
  readonly pagination: {
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
  };
}

export interface DocumentHistoryEventDto {
  readonly id: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly comment: string | null;
  readonly status: string | null;
  readonly actor: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
    readonly role: UserRole;
  } | null;
  readonly createdAt: string;
}

export interface AuthorizedFileResult {
  readonly absolutePath: string;
  readonly downloadName: string;
  readonly mimeType: string;
}
