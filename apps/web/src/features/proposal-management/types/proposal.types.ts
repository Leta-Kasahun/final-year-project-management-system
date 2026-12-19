import type { PaginationMetadata } from "@/shared/types";

export type ProposalStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "REVISION_REQUESTED"
  | "APPROVED"
  | "REJECTED";

export type ProposalDecision = "APPROVE" | "REJECT" | "REQUEST_REVISION";
export type ProposalSubmitMode = "DRAFT" | "SUBMIT";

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
    decidedAt: string | null;
  } | null;
  existingProposalId: string | null;
  canSubmit: boolean;
  reason: string | null;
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
  uploadedAt: string;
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
  reviewedAt: string;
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
  createdAt: string;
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
  submittedAt: string;
  lastReviewedAt: string | null;
  approvedAt: string | null;
  approvedByReviewId: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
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

export interface ListProposalsParams {
  page?: number;
  limit?: number;
  status?: ProposalStatus;
  studentId?: string;
  search?: string;
  sortBy?: "submittedAt" | "lastReviewedAt" | "approvedAt";
  sortOrder?: "asc" | "desc";
}

export interface SubmitProposalInput {
  document: File;
  approvedTitleId?: string;
  submitMode?: ProposalSubmitMode;
}

export interface SubmitReviewInput {
  versionId: string;
  decision: ProposalDecision;
  comments?: string;
  requiredCorrections?: string;
}

export interface ProposalPrerequisiteResponse {
  success: boolean;
  data: ProposalPrerequisiteDto;
}

export interface ProposalListResponse {
  success: boolean;
  data: ProposalDto[];
  pagination: PaginationMetadata;
}

export interface ProposalResponse {
  success: boolean;
  data: ProposalDto;
  message?: string;
}

export interface ProposalVersionResponse {
  success: boolean;
  data: ProposalVersionDto;
  message?: string;
}

export interface ProposalReviewResponse {
  success: boolean;
  data: ProposalReviewDto;
  message?: string;
}

export interface ProposalVersionsResponse {
  success: boolean;
  data: ProposalVersionDto[];
}

export interface ProposalReviewsResponse {
  success: boolean;
  data: ProposalReviewDto[];
}

export interface ProposalHistoryResponse {
  success: boolean;
  data: ProposalHistoryEventDto[];
}
