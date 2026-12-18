export type DocumentType = "SRS";

export type DocumentStatus =
  | "DRAFT"
  | "SUBMITTED"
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
  isLeader: boolean;
  canUpload: boolean;
  documents: ProjectDocumentItem[];
  repositoryReference: RepositoryReferenceItem | null;
}

export interface UploadDocumentParams {
  groupId: string;
  type: DocumentType;
  file: File;
  note?: string;
}

export interface RegisterRepoParams {
  groupId: string;
  url: string;
}
