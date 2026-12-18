export type DocumentType = "SRS";

export type DocumentStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REVISION_REQUESTED";

export type ReviewableDocumentStatus =
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REVISION_REQUESTED";

export interface DocumentUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}

export interface DocumentVersionItem {
  id: string;
  documentId: string;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  note: string | null;
  uploadedBy: DocumentUserSummary;
  uploadedAt: string;
}

export interface ProjectDocumentItem {
  id: string;
  groupId: string;
  type: DocumentType;
  status: DocumentStatus;
  currentVersionId: string | null;
  submittedAt: string | null;
  currentVersion: DocumentVersionItem | null;
  versions: DocumentVersionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface RepositoryReferenceItem {
  id: string;
  groupId: string;
  url: string;
  isValidated: boolean;
  registeredBy: DocumentUserSummary;
  registeredAt: string;
  updatedAt: string;
}

export interface GroupWorkspaceResponse {
  groupId: string;
  groupName: string;
  academicCycleName?: string;
  isLeader: boolean;
  canUpload: boolean;
  hasApprovedProposal: boolean;
  lockReason: string | null;
  documents: ProjectDocumentItem[];
  repositoryReference: RepositoryReferenceItem | null;
}

export interface WorkspaceListItem {
  groupId: string;
  groupName: string;
  academicCycleName: string;
  approvedTitle: string | null;
  srsStatus: Exclude<DocumentStatus, "DRAFT"> | null;
  srsVersionCount: number;
  srsSubmittedAt: string | null;
  currentVersionId: string | null;
  currentFileName: string | null;
  hasRepository: boolean;
  repositoryUrl: string | null;
}

export interface ListWorkspacesQuery {
  page?: number;
  limit?: number;
  search?: string;
  srsStatus?:
    | "NONE"
    | "SUBMITTED"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "REVISION_REQUESTED";
  repoStatus?: "REGISTERED" | "NOT_REGISTERED";
  sortBy?: "name" | "submittedAt";
  sortOrder?: "asc" | "desc";
}

export interface DocumentHistoryEvent {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  comment: string | null;
  status: string | null;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  } | null;
  createdAt: string;
}

export interface UploadDocumentParams {
  groupId: string;
  type: DocumentType;
  file: File;
  note?: string;
  submitMode?: "DRAFT" | "SUBMITTED";
}

export interface UpdateDocumentStatusParams {
  groupId: string;
  type: DocumentType;
  status: ReviewableDocumentStatus;
  comment?: string;
}

export interface RegisterRepoParams {
  groupId: string;
  url: string;
}
