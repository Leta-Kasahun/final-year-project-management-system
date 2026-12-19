import type {
  ProposalDecision,
  ProposalStatus,
} from "../../../generated/prisma/client.js";
import type {
  ProposalDto,
  ProposalHistoryEventDto,
  ProposalReviewDto,
  ProposalVersionDto,
} from "../types/index.js";

interface UserSummaryRecord {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
}

interface ProposalVersionRecord {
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
  uploadedBy: UserSummaryRecord;
}

interface ProposalReviewRecord {
  id: string;
  proposalId: string;
  versionId: string;
  reviewerId: string;
  decision: ProposalDecision;
  comments: string | null;
  requiredCorrections: string | null;
  reviewedAt: Date;
  reviewer: UserSummaryRecord;
  version: { id: string; versionNumber: number };
}

interface ProposalSummaryRecord {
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
  student: UserSummaryRecord & { studentId: string | null };
  currentVersion: ProposalVersionRecord | null;
  _count: { versions: number; reviews: number };
}

interface AuditLogRecord {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  createdAt: Date;
  actor: (UserSummaryRecord & { role: string }) | null;
}

export interface ProposalContextMaps {
  groupMap: Map<string, { id: string; name: string; academicCycleName: string }>;
  titleMap: Map<string, { id: string; title: string }>;
}

export function toProposalVersionDto(
  version: ProposalVersionRecord,
): ProposalVersionDto {
  return {
    id: version.id,
    proposalId: version.proposalId,
    versionNumber: version.versionNumber,
    fileUrl: version.fileUrl,
    fileName: version.fileName,
    fileSize: version.fileSize,
    fileMimeType: version.fileMimeType,
    uploadedById: version.uploadedById,
    status: version.status,
    uploadedAt: version.uploadedAt,
    uploadedBy: version.uploadedBy,
  };
}

export function toProposalReviewDto(
  review: ProposalReviewRecord,
): ProposalReviewDto {
  return {
    id: review.id,
    proposalId: review.proposalId,
    versionId: review.versionId,
    reviewerId: review.reviewerId,
    decision: review.decision,
    comments: review.comments,
    requiredCorrections: review.requiredCorrections,
    reviewedAt: review.reviewedAt,
    reviewer: review.reviewer,
    version: review.version,
  };
}

export function toProposalHistoryEventDto(
  log: AuditLogRecord,
): ProposalHistoryEventDto {
  const metadata =
    log.metadata && typeof log.metadata === "object" && !Array.isArray(log.metadata)
      ? (log.metadata as Record<string, unknown>)
      : null;

  return {
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    metadata,
    createdAt: log.createdAt,
    actor: log.actor,
  };
}

export function toProposalDto(
  proposal: ProposalSummaryRecord,
  context?: ProposalContextMaps,
): ProposalDto {
  const group = proposal.groupId
    ? (context?.groupMap.get(proposal.groupId) ?? null)
    : null;
  const approvedTitle = proposal.approvedTitleId
    ? (context?.titleMap.get(proposal.approvedTitleId) ?? null)
    : null;

  const isInitialUnreviewed =
    proposal.status === "DRAFT" ||
    (proposal.status === "PENDING_REVIEW" &&
      proposal._count.reviews === 0 &&
      proposal._count.versions <= 1);

  return {
    id: proposal.id,
    groupId: proposal.groupId,
    studentId: proposal.studentId,
    approvedTitleId: proposal.approvedTitleId,
    status: proposal.status,
    currentVersionId: proposal.currentVersionId,
    submittedAt: proposal.submittedAt,
    lastReviewedAt: proposal.lastReviewedAt,
    approvedAt: proposal.approvedAt,
    approvedByReviewId: proposal.approvedByReviewId,
    deletedAt: proposal.deletedAt,
    createdAt: proposal.createdAt,
    updatedAt: proposal.updatedAt,
    canUpdateFile: isInitialUnreviewed,
    canSubmitDraft:
      proposal.status === "DRAFT" && Boolean(proposal.currentVersionId),
    canDelete: isInitialUnreviewed,
    student: proposal.student,
    group,
    approvedTitle,
    ...(proposal.currentVersion
      ? { currentVersion: toProposalVersionDto(proposal.currentVersion) }
      : {}),
  };
}
