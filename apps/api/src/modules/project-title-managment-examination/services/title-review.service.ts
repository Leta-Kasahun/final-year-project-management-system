import { promises as fs } from "node:fs";
import {
  ProjectTitleStatus,
  TitleDecisionType,
  TitleRoundStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import {
  AuditAction,
  AuditEntityType,
  ForbiddenError,
  NotFoundError,
  emitDomainEvent,
  resolveSafeUploadPath,
  sanitizeDownloadFilename,
} from "../../../shared/index.js";
import { titleMutationRepository, titleQueryRepository } from "../repository/index.js";
import type {
  ListTitleRoundsQuery,
  SubmitTitleDecisionInput,
  TitleMonitoringQuery,
} from "../schemas/index.js";
import type {
  AuthorizedFileResult,
  PaginatedMonitoringResult,
  PaginatedRoundsResult,
  TitleRequestContext,
} from "../types/index.js";
import {
  toGroupMonitoringDto,
  toProjectTitleDto,
  toTitleDecisionDto,
  toTitleRoundDto,
} from "./title.mapper.js";

function assertCanAccessGroupRecord(
  ctx: TitleRequestContext,
  members: readonly { student: { userId: string } }[],
  advisors: readonly { advisor: { userId: string } }[],
  allowDraft: boolean,
  isDraft: boolean,
) {
  if (ctx.actorRole === UserRole.EXAMINER_COMMITTEE) {
    if (isDraft) throw new ForbiddenError("Draft rounds are private to the group");
    return;
  }
  if (ctx.actorRole === UserRole.DEPARTMENT_HEAD) {
    if (isDraft) throw new ForbiddenError("Draft rounds are private to the group");
    return;
  }
  if (ctx.actorRole === UserRole.STUDENT) {
    const isMember = members.some((m) => m.student.userId === ctx.actorId);
    if (!isMember || (isDraft && !allowDraft)) {
      throw new ForbiddenError("You do not have access to this group's titles");
    }
    return;
  }
  if (ctx.actorRole === UserRole.ADVISOR) {
    const isAssigned = advisors.some((a) => a.advisor.userId === ctx.actorId);
    if (!isAssigned || isDraft) {
      throw new ForbiddenError("You are not assigned to this group");
    }
    return;
  }
  throw new ForbiddenError("Insufficient permissions");
}

export const titleReviewService = {
  async listRounds(query: ListTitleRoundsQuery): Promise<PaginatedRoundsResult> {
    const { items, total } = await titleQueryRepository.listExaminerRounds(query);
    return {
      items: items.map(toTitleRoundDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getRoundById(roundId: string, ctx: TitleRequestContext) {
    const round = await titleQueryRepository.findRoundById(roundId);
    if (!round) throw new NotFoundError("Title submission round not found");

    const groupInfo = await titleQueryRepository.findGroupMembershipAndAdvisor(
      round.groupId,
    );
    if (!groupInfo) throw new NotFoundError("Project group not found");

    assertCanAccessGroupRecord(
      ctx,
      groupInfo.members,
      groupInfo.advisorAssignments,
      true,
      round.status === TitleRoundStatus.DRAFT,
    );

    const allGroupRounds = await titleQueryRepository.findRoundsByGroup(round.groupId);
    const history = allGroupRounds
      .filter((r) => r.status !== TitleRoundStatus.DRAFT)
      .map(toTitleRoundDto);

    return { round: toTitleRoundDto(round), history };
  },

  async startReview(roundId: string, ctx: TitleRequestContext) {
    const updated = await titleMutationRepository.startRoundReview(roundId, {
      actorId: ctx.actorId,
      action: AuditAction.TITLE_REVIEW_STARTED,
      entityType: AuditEntityType.TITLE_SUBMISSION_ROUND,
      entityId: roundId,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    return toTitleRoundDto(updated);
  },

  async recordDecision(
    roundId: string,
    input: SubmitTitleDecisionInput,
    ctx: TitleRequestContext,
  ) {
    const titleComments = new Map<string, string | null>();
    for (const review of input.titleReviews ?? []) {
      const normalized = review.comment?.trim();
      titleComments.set(review.titleId, normalized ? normalized : null);
    }

    const isApproved = input.decisionType === TitleDecisionType.APPROVED;
    const updated = await titleMutationRepository.recordRoundDecision({
      roundId,
      decisionType: input.decisionType,
      ...(input.selectedTitleId !== undefined
        ? { selectedTitleId: input.selectedTitleId }
        : {}),
      ...(input.feedback !== undefined ? { feedback: input.feedback.trim() } : {}),
      titleComments,
      decidedById: ctx.actorId,
      audit: {
        actorId: ctx.actorId,
        action: isApproved
          ? AuditAction.TITLE_APPROVED
          : AuditAction.TITLE_ROUND_REJECTED,
        entityType: AuditEntityType.TITLE_DECISION,
        entityId: roundId,
        metadata: {
          roundId,
          decisionType: input.decisionType,
          selectedTitleId: input.selectedTitleId ?? null,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      },
    });

    const dto = toTitleRoundDto(updated);
    const approvedTitle = dto.titles.find((t) => t.id === input.selectedTitleId)?.title;
    emitDomainEvent("title:round-decided", {
      groupId: dto.groupId,
      roundId: dto.id,
      decisionType: isApproved ? "APPROVED" : "REJECTED_ALL",
      ...(approvedTitle ? { approvedTitle } : {}),
    });
    return dto;
  },

  async listMonitoring(
    query: TitleMonitoringQuery,
  ): Promise<PaginatedMonitoringResult> {
    const { items, total } = await titleQueryRepository.listGroupMonitoring(query);
    return {
      items: items.map(toGroupMonitoringDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getApprovedTitle(groupId: string, ctx: TitleRequestContext) {
    const groupInfo = await titleQueryRepository.findGroupMembershipAndAdvisor(groupId);
    if (!groupInfo) throw new NotFoundError("Project group not found");

    if (ctx.actorRole !== UserRole.PROPOSAL_COMMITTEE) {
      assertCanAccessGroupRecord(
        ctx,
        groupInfo.members,
        groupInfo.advisorAssignments,
        false,
        false,
      );
    }

    const approvedRound = await titleQueryRepository.findApprovedRoundForGroup(groupId);
    if (!approvedRound || !approvedRound.decision) {
      return { groupId, approvedTitle: null, decision: null };
    }

    const selected = approvedRound.titles.find(
      (t) => t.id === approvedRound.decision?.selectedTitleId,
    );
    return {
      groupId,
      approvedTitle: selected ? toProjectTitleDto(selected) : null,
      decision: toTitleDecisionDto(approvedRound.decision),
    };
  },

  async getAuthorizedTitleFile(
    titleId: string,
    ctx: TitleRequestContext,
  ): Promise<AuthorizedFileResult> {
    const title = await titleQueryRepository.findTitleWithContextById(titleId);
    if (!title || !title.filePath || !title.fileName) {
      throw new NotFoundError("Title PDF attachment not found");
    }

    const isDraft = title.round.status === TitleRoundStatus.DRAFT;
    if (ctx.actorRole === UserRole.PROPOSAL_COMMITTEE) {
      if (title.status !== ProjectTitleStatus.APPROVED) {
        throw new ForbiddenError(
          "Proposal Committee can only access approved project title documents",
        );
      }
    } else {
      assertCanAccessGroupRecord(
        ctx,
        title.round.group.members,
        title.round.group.advisorAssignments,
        true,
        isDraft,
      );
    }

    const absolutePath = resolveSafeUploadPath(title.filePath);
    try {
      await fs.access(absolutePath);
    } catch {
      throw new NotFoundError("Stored PDF file could not be found on server");
    }

    return {
      absolutePath,
      downloadName: sanitizeDownloadFilename(title.fileName),
      mimeType: title.mimeType ?? "application/pdf",
    };
  },
};


