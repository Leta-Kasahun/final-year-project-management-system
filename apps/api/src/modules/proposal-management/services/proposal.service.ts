import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import type { ProposalDecision, ProposalStatus } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { NotificationType } from "../../../generated/prisma/client.js";
import { notificationService } from "../../notification-management/index.js";
import { proposalRepository } from "../repository/index.js";
import type {
  ListProposalsQuery,
  ListProposalsResult,
  ProposalDto,
  ProposalRequestContext,
  ProposalReviewDto,
  ProposalVersionDto,
  SubmitProposalInput,
  SubmitProposalRevisionInput,
  SubmitReviewInput,
} from "../types/index.js";

export const proposalService = {
  async submitProposal(
    input: SubmitProposalInput,
    ctx: ProposalRequestContext
  ): Promise<ProposalDto> {
    if (input.studentId !== ctx.actorId && ctx.actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("You can only submit proposals for yourself");
    }

    const existingProposal = await proposalRepository.findByStudentId(input.studentId);
    if (existingProposal) {
      throw new BadRequestError("You have already submitted a proposal");
    }

    const proposal = await proposalRepository.create(input);

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: AuditAction.PROPOSAL_SUBMITTED,
        entityType: AuditEntityType.PROPOSAL,
        entityId: proposal.id,
        metadata: { studentId: input.studentId, fileName: input.fileName },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    return toProposalDto(proposal);
  },

  async listProposals(query: ListProposalsQuery, ctx: ProposalRequestContext): Promise<ListProposalsResult> {
    let finalQuery = query;

    if (ctx.actorRole === "STUDENT") {
      finalQuery = { ...query, studentId: ctx.actorId };
    }

    const { items, total } = await proposalRepository.findMany(finalQuery);

    return {
      items: items.map(toProposalDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getProposalById(id: string, ctx: ProposalRequestContext): Promise<ProposalDto> {
    const proposal = await proposalRepository.findById(id);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (
      ctx.actorRole === "STUDENT" &&
      proposal.studentId !== ctx.actorId
    ) {
      throw new ForbiddenError("You can only view your own proposal");
    }

    return toProposalDto(proposal);
  },

  async submitRevision(
    proposalId: string,
    input: Omit<SubmitProposalRevisionInput, "proposalId">,
    ctx: ProposalRequestContext
  ): Promise<ProposalVersionDto> {
    const proposal = await proposalRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (proposal.studentId !== ctx.actorId && ctx.actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("You can only submit revisions for your own proposal");
    }

    if (proposal.status !== "REVISION_REQUESTED") {
      throw new BadRequestError("Proposal is not in revision requested status");
    }

    const version = await proposalRepository.createVersion({
      proposalId,
      ...input,
    });

    if (!version) {
      throw new NotFoundError("Failed to create proposal version");
    }

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: AuditAction.PROPOSAL_VERSION_UPLOADED,
        entityType: AuditEntityType.PROPOSAL_VERSION,
        entityId: version.id,
        metadata: { proposalId, versionNumber: version.versionNumber },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    return toProposalVersionDto(version);
  },

  async submitReview(
    proposalId: string,
    input: Omit<SubmitReviewInput, "proposalId">,
    ctx: ProposalRequestContext
  ): Promise<ProposalReviewDto> {
    if (ctx.actorRole !== "PROPOSAL_COMMITTEE" && ctx.actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("Only Proposal Committee members can review proposals");
    }

    const proposal = await proposalRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (proposal.status === "APPROVED" || proposal.status === "REJECTED") {
      throw new BadRequestError("Proposal has already been finalized");
    }

    if (input.decision === "REQUEST_REVISION" && !input.requiredCorrections) {
      throw new BadRequestError("Required corrections must be provided when requesting revision");
    }

    const review = await proposalRepository.createReview({
      proposalId,
      ...input,
      reviewerId: ctx.actorId,
    });

    let auditAction: AuditAction;
    switch (input.decision) {
      case "APPROVE":
        auditAction = AuditAction.PROPOSAL_APPROVED;
        break;
      case "REJECT":
        auditAction = AuditAction.PROPOSAL_REJECTED;
        break;
      case "REQUEST_REVISION":
        auditAction = AuditAction.PROPOSAL_REVISION_REQUESTED;
        break;
    }

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: auditAction,
        entityType: AuditEntityType.PROPOSAL_REVIEW,
        entityId: review.id,
        metadata: { proposalId, decision: input.decision },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    const isRevision = input.decision === "REQUEST_REVISION";
    await notificationService.createNotification({
      recipientId: proposal.studentId,
      title: isRevision ? "Proposal revision requested" : "Proposal decision published",
      message: isRevision
        ? `Your proposal needs revision. Corrections: ${input.requiredCorrections}`
        : `Your proposal decision is: ${input.decision}.`,
      type: isRevision
        ? NotificationType.REVISION_REQUESTED
        : NotificationType.PROPOSAL_DECISION,
    }).catch((error: unknown) => {
      console.error("Proposal decision notification failed:", error);
    });
    return toProposalReviewDto(review);
  },

  async getProposalVersions(proposalId: string, ctx: ProposalRequestContext): Promise<ProposalVersionDto[]> {
    const proposal = await proposalRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (
      ctx.actorRole === "STUDENT" &&
      proposal.studentId !== ctx.actorId
    ) {
      throw new ForbiddenError("You can only view versions of your own proposal");
    }

    const versions = await proposalRepository.getVersions(proposalId);
    return versions.map(toProposalVersionDto);
  },

  async getProposalReviews(proposalId: string, ctx: ProposalRequestContext): Promise<ProposalReviewDto[]> {
    const proposal = await proposalRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (
      ctx.actorRole === "STUDENT" &&
      proposal.studentId !== ctx.actorId
    ) {
      throw new ForbiddenError("You can only view reviews of your own proposal");
    }

    const reviews = await proposalRepository.getReviews(proposalId);
    return reviews.map(toProposalReviewDto);
  },
};

function toProposalDto(proposal: { student: { id: string; username: string; studentId: string | null; firstName: string; lastName: string }; currentVersion: ({ uploadedBy: { id: string; username: string; firstName: string; lastName: string } } & { id: string; proposalId: string; versionNumber: number; fileUrl: string; fileName: string; fileSize: number; fileMimeType: string; uploadedById: string; status: string; uploadedAt: Date }) | null } & { id: string; groupId: string | null; studentId: string; approvedTitleId: string | null; status: string; currentVersionId: string | null; submittedAt: Date; lastReviewedAt: Date | null; approvedAt: Date | null; approvedByReviewId: string | null; createdAt: Date; updatedAt: Date }): ProposalDto {
  return {
    id: proposal.id,
    groupId: proposal.groupId,
    studentId: proposal.studentId,
    approvedTitleId: proposal.approvedTitleId,
    status: proposal.status as ProposalStatus,
    currentVersionId: proposal.currentVersionId,
    submittedAt: proposal.submittedAt,
    lastReviewedAt: proposal.lastReviewedAt,
    approvedAt: proposal.approvedAt,
    approvedByReviewId: proposal.approvedByReviewId,
    createdAt: proposal.createdAt,
    updatedAt: proposal.updatedAt,
    student: {
      id: proposal.student.id,
      firstName: proposal.student.firstName,
      lastName: proposal.student.lastName,
      username: proposal.student.username,
      studentId: proposal.student.studentId,
    },
    ...(proposal.currentVersion
      ? { currentVersion: toProposalVersionDto(proposal.currentVersion) }
      : {}),
  };
}

function toProposalVersionDto(
  version: { uploadedBy: { id: string; username: string; firstName: string; lastName: string } } & { id: string; proposalId: string; versionNumber: number; fileUrl: string; fileName: string; fileSize: number; fileMimeType: string; uploadedById: string; status: string; uploadedAt: Date }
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
    status: version.status as ProposalStatus,
    uploadedAt: version.uploadedAt,
    uploadedBy: {
      id: version.uploadedBy.id,
      firstName: version.uploadedBy.firstName,
      lastName: version.uploadedBy.lastName,
      username: version.uploadedBy.username,
    },
  };
}

function toProposalReviewDto(
  review: { version: { id: string; versionNumber: number }; reviewer: { id: string; username: string; firstName: string; lastName: string } } & { comments: string | null; id: string; proposalId: string; versionId: string; reviewerId: string; decision: string; requiredCorrections: string | null; reviewedAt: Date }
): ProposalReviewDto {
  return {
    id: review.id,
    proposalId: review.proposalId,
    versionId: review.versionId,
    reviewerId: review.reviewerId,
    decision: review.decision as ProposalDecision,
    comments: review.comments,
    requiredCorrections: review.requiredCorrections,
    reviewedAt: review.reviewedAt,
    reviewer: {
      id: review.reviewer.id,
      firstName: review.reviewer.firstName,
      lastName: review.reviewer.lastName,
      username: review.reviewer.username,
    },
    version: {
      id: review.version.id,
      versionNumber: review.version.versionNumber,
    },
  };
}


