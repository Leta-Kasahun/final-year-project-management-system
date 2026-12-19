import { promises as fs } from "node:fs";
import { UserRole } from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  emitDomainEvent,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import { prisma } from "../../../lib/prisma.js";
import {
  proposalMutationRepository,
  proposalQueryRepository,
  type ProposalScopeFilter,
} from "../repository/index.js";
import type {
  AuthorizedProposalFileResult,
  ListProposalsQuery,
  ListProposalsResult,
  ProposalDto,
  ProposalHistoryEventDto,
  ProposalRequestContext,
  ProposalReviewDto,
  ProposalVersionDto,
  SubmitReviewInput,
} from "../types/index.js";
import { assertProposalReadAccess } from "./proposal-access.helper.js";
import {
  toProposalDto,
  toProposalHistoryEventDto,
  toProposalReviewDto,
  toProposalVersionDto,
} from "./proposal.mapper.js";

export const proposalReviewService = {
  async listProposals(
    query: ListProposalsQuery,
    ctx: ProposalRequestContext,
  ): Promise<ListProposalsResult> {
    let scope: ProposalScopeFilter | undefined;
    const includeDrafts =
      ctx.actorRole === UserRole.STUDENT ||
      ctx.actorRole === UserRole.SUPER_ADMIN;

    if (ctx.actorRole === UserRole.STUDENT) {
      const active = await proposalQueryRepository.findActiveStudentGroup(ctx.actorId);
      scope = active
        ? {
            groupIds: [active.group.id],
            memberUserIds: active.group.members.map((m) => m.student.userId),
          }
        : { memberUserIds: [ctx.actorId] };
    } else if (ctx.actorRole === UserRole.ADVISOR) {
      scope = await proposalQueryRepository.findAdvisorScope(ctx.actorId);
    }

    const { items, total } = await proposalQueryRepository.findMany(
      query,
      scope,
      includeDrafts,
    );
    const contextMaps = await proposalQueryRepository.findContextMaps(items);

    return {
      items: items.map((item) => toProposalDto(item, contextMaps)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getProposalById(
    id: string,
    ctx: ProposalRequestContext,
  ): Promise<ProposalDto> {
    const proposal = await proposalQueryRepository.findById(id);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalReadAccess(proposal, ctx);
    const contextMaps = await proposalQueryRepository.findContextMaps([proposal]);
    return toProposalDto(proposal, contextMaps);
  },

  async getProposalVersions(
    proposalId: string,
    ctx: ProposalRequestContext,
  ): Promise<ProposalVersionDto[]> {
    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalReadAccess(proposal, ctx);
    const versions = await proposalQueryRepository.getVersions(proposalId);
    return versions.map(toProposalVersionDto);
  },

  async getProposalReviews(
    proposalId: string,
    ctx: ProposalRequestContext,
  ): Promise<ProposalReviewDto[]> {
    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalReadAccess(proposal, ctx);
    const reviews = await proposalQueryRepository.getReviews(proposalId);
    return reviews.map(toProposalReviewDto);
  },

  async getProposalHistory(
    proposalId: string,
    ctx: ProposalRequestContext,
  ): Promise<ProposalHistoryEventDto[]> {
    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    await assertProposalReadAccess(proposal, ctx);
    const versionIds = proposal.versions.map((v) => v.id);
    const reviewIds = proposal.reviews.map((r) => r.id);
    const events = await proposalQueryRepository.getHistory(
      proposalId,
      versionIds,
      reviewIds,
    );
    return events.map(toProposalHistoryEventDto);
  },

  async submitReview(
    proposalId: string,
    input: Omit<SubmitReviewInput, "proposalId">,
    ctx: ProposalRequestContext,
  ): Promise<ProposalReviewDto> {
    if (
      ctx.actorRole !== UserRole.PROPOSAL_COMMITTEE &&
      ctx.actorRole !== UserRole.ADVISOR &&
      ctx.actorRole !== UserRole.SUPER_ADMIN
    ) {
      throw new ForbiddenError(
        "Only Proposal Committee members or assigned advisors can review proposals",
      );
    }

    const proposal = await proposalQueryRepository.findById(proposalId);
    if (!proposal) {
      throw new NotFoundError("Proposal not found");
    }

    if (ctx.actorRole === UserRole.ADVISOR) {
      const assigned = await proposalQueryRepository.isAdvisorAssignedToGroup(
        ctx.actorId,
        proposal.groupId,
        proposal.studentId,
      );
      if (!assigned) {
        throw new ForbiddenError("You are not assigned to this project group");
      }
    }

    if (proposal.status !== "PENDING_REVIEW") {
      throw new BadRequestError(
        "Proposal must be in pending review status to record a decision",
      );
    }

    if (proposal.currentVersionId !== input.versionId) {
      throw new BadRequestError(
        "Only the latest submitted proposal version can be reviewed",
      );
    }

    if (
      input.decision === "REQUEST_REVISION" &&
      !input.requiredCorrections?.trim()
    ) {
      throw new BadRequestError(
        "Required corrections must be provided when requesting revision",
      );
    }

    const review = await proposalMutationRepository.createReview({
      proposalId,
      ...input,
      reviewerId: ctx.actorId,
    });

    const auditAction =
      input.decision === "APPROVE"
        ? AuditAction.PROPOSAL_APPROVED
        : input.decision === "REJECT"
          ? AuditAction.PROPOSAL_REJECTED
          : AuditAction.PROPOSAL_REVISION_REQUESTED;

    await prisma.auditLog.create({
      data: {
        actorId: ctx.actorId,
        action: auditAction,
        entityType: AuditEntityType.PROPOSAL_REVIEW,
        entityId: review.id,
        metadata: {
          proposalId,
          versionId: input.versionId,
          decision: input.decision,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    emitDomainEvent("proposal:reviewed", {
      proposalId,
      groupId: proposal.groupId,
      studentId: proposal.studentId,
      decision: input.decision,
    });

    return toProposalReviewDto(review);
  },

  async getAuthorizedVersionFile(
    versionId: string,
    ctx: ProposalRequestContext,
  ): Promise<AuthorizedProposalFileResult> {
    const version = await proposalQueryRepository.findVersionWithProposal(versionId);
    if (!version) {
      throw new NotFoundError("Proposal version not found");
    }

    await assertProposalReadAccess(version.proposal, ctx);

    const normalizedRelative = version.fileUrl.replace(/^\/+uploads\/+/i, "");
    const absolutePath = resolveSafeUploadPath(normalizedRelative);
    try {
      await fs.access(absolutePath);
    } catch {
      throw new NotFoundError("Stored proposal PDF file could not be found on server");
    }

    return {
      absolutePath,
      downloadName: sanitizeDownloadFilename(version.fileName),
      mimeType: version.fileMimeType || "application/pdf",
    };
  },
};
