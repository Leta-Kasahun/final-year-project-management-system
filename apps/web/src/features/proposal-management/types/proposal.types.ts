export type ProposalStatus = "PENDING_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "REJECTED";
export type ProposalDecision = "APPROVE" | "REJECT" | "REQUEST_REVISION";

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
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    studentId: string | null;
  };
  currentVersion?: ProposalVersionDto;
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

export interface ListProposalsParams {
  page?: number;
  limit?: number;
  status?: ProposalStatus;
  studentId?: string;
  sortBy?: "submittedAt" | "lastReviewedAt" | "approvedAt";
  sortOrder?: "asc" | "desc";
}

export interface SubmitProposalInput {
  document: File;
  approvedTitleId?: string;
}

export interface SubmitReviewInput {
  versionId: string;
  decision: ProposalDecision;
  comments?: string;
  requiredCorrections?: string;
}

export interface ProposalListResponse {
  success: boolean;
  data: ProposalDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ProposalResponse {
  success: boolean;
  data: ProposalDto;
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
