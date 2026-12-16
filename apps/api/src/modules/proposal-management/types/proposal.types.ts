import type {
  Proposal,
  ProposalDecision,
  ProposalReview,
  ProposalStatus,
  ProposalVersion,
  User,
} from "../../../generated/prisma/client.js";

export interface ProposalRequestContext {
  actorId: string;
  actorRole: string;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface SubmitProposalInput {
  studentId: string;
  approvedTitleId?: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  fileMimeType: string;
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
  comments?: string;
  requiredCorrections?: string;
}

export interface ListProposalsQuery {
  page: number;
  limit: number;
  status?: ProposalStatus;
  studentId?: string;
  sortBy?: "submittedAt" | "lastReviewedAt" | "approvedAt";
  sortOrder?: "asc" | "desc";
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
  createdAt: Date;
  updatedAt: Date;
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

export interface ProposalWithDetails extends Omit<Proposal, "student"> {
  student: User;
  versions: ProposalVersion[];
  reviews: ProposalReview[];
  currentVersion: ProposalVersion | null;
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
