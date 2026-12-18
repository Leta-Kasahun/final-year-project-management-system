import type {
  ProposalDecision,
  ProposalStatus,
} from "../../../generated/prisma/client.js";

export type ProposalSubmitMode = "DRAFT" | "SUBMIT";

export interface ProposalRequestContext {
  actorId: string;
  actorRole: string;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface ProposalPrerequisiteDto {
  hasActiveGroup: boolean;
  isLeader: boolean;
  group: {
    id: string;
    name: string;
    academicCycleName: string;
  } | null;
  approvedTitle: {
    id: string;
    title: string;
    description: string;
    roundId: string;
    roundNumber: number;
    decidedAt: Date | null;
  } | null;
  existingProposalId: string | null;
  canSubmit: boolean;
  reason: string | null;
}

export interface SubmitProposalInput {
  groupId: string;
  studentId: string;
  approvedTitleId: string;
  status: "DRAFT" | "PENDING_REVIEW";
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
}

export interface UpdateProposalFileInput {
  proposalId: string;
  versionId: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
  uploadedById: string;
}

export interface SubmitProposalRevisionInput {
  proposalId: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
  uploadedById: string;
}

export interface SubmitReviewInput {
  proposalId: string;
  versionId: string;
  reviewerId: string;
  decision: ProposalDecision;
  comments?: string | undefined;
  requiredCorrections?: string | undefined;
}

export interface ListProposalsQuery {
  page: number;
  limit: number;
  status?: ProposalStatus | undefined;
  studentId?: string | undefined;
  search?: string | undefined;
  sortBy: "submittedAt" | "lastReviewedAt" | "approvedAt";
  sortOrder: "asc" | "desc";
}

export interface ProposalVersionDto {
  id: string;
  proposalId: string;
  versionNumber: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
  uploadedById: string;
  status: ProposalStatus;
  uploadedAt: Date;
  uploadedBy: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
  };
}

export interface ProposalReviewDto {
  id: string;
  proposalId: string;
  versionId: string;
  reviewerId: string;
  decision: ProposalDecision;
  comments: string | null;
  requiredCorrections: string | null;
  reviewedAt: Date;
  reviewer: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
  };
  version: {
    id: string;
    versionNumber: number;
  };
}

export interface ProposalHistoryEventDto {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    role: string;
  } | null;
}

export interface ProposalDto {
  id: string;
  groupId: string | null;
  studentId: string;
  approvedTitleId: string | null;
  status: ProposalStatus;
  currentVersionId: string | null;
  submittedAt: Date;
  lastReviewedAt: Date | null;
  approvedAt: Date | null;
  approvedByReviewId: string | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  canUpdateFile: boolean;
  canSubmitDraft: boolean;
  canDelete: boolean;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    studentId: string | null;
  };
  group?: {
    id: string;
    name: string;
    academicCycleName: string;
  } | null;
  approvedTitle?: {
    id: string;
    title: string;
  } | null;
  currentVersion?: ProposalVersionDto;
}

export interface AuthorizedProposalFileResult {
  absolutePath: string;
  downloadName: string;
  mimeType: string;
}

export interface ListProposalsResult {
  items: ProposalDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
