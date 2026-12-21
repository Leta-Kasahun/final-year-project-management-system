import {
  AppealComponentDecisionType,
  AppealComponentType,
  AppealCorrectionStatus,
  AppealHistoryAction,
  type AppealOverallRecommendation,
  AppealStatus,
  NotificationType,
  type Prisma,
  UserRole,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { AuditAction, AuditEntityType } from "../../../shared/enums/index.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/exceptions/index.js";
import {
  applyAppealResultCorrection,
  type AdvisorCriteriaUpdate,
} from "../../grade-calculation-result-publication/index.js";
import {
  appealRepository,
  mapAppealDetail,
} from "../repository/appeal.repository.js";
import type { AppealActor } from "../types/appeal.types.js";
import { sendAppealNotificationOnce } from "./appeal-notification.service.js";
import {
  deriveFinalAppealStatus,
  isAdvisorConflictOfInterest,
  isValidComponentMark,
} from "./appeal-rules.util.js";

function toAdvisorCriteriaUpdate(
  raw: unknown,
): AdvisorCriteriaUpdate | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: AdvisorCriteriaUpdate = {};
  const keys = [
    "cp1Mark",
    "cp2Mark",
    "cp3Mark",
    "cp4Mark",
    "cp5Mark",
    "cp6Mark",
  ] as const;
  for (const key of keys) {
    if (typeof obj[key] === "number" && Number.isFinite(obj[key])) {
      out[key] = obj[key];
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

async function loadMappedDetail(appealId: string) {
  const row = await appealRepository.findDetailById(appealId);
  if (!row) throw new NotFoundError("Appeal not found.");
  return mapAppealDetail(row);
}

export const appealWorkflowService = {
  async requestAdditionalInfo(
    actor: AppealActor,
    appealId: string,
    message: string,
  ) {
    const { studentUserId, infoRequestId } = await prisma.$transaction(
      async (tx) => {
        const appeal = await tx.appeal.findUnique({ where: { id: appealId } });
        if (!appeal) throw new NotFoundError("Appeal not found.");
        if (
          appeal.status !== AppealStatus.SUBMITTED &&
          appeal.status !== AppealStatus.UNDER_REVIEW
        ) {
          throw new ConflictError(
            "Additional information can only be requested for submitted or under-review appeals.",
          );
        }

        const req = await tx.appealInfoRequest.create({
          data: {
            appealId: appeal.id,
            requestedById: actor.userId,
            message: message.trim(),
          },
        });

        await tx.appeal.update({
          where: { id: appeal.id },
          data: { status: AppealStatus.RETURNED_FOR_INFORMATION },
        });

        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.INFO_REQUESTED,
            fromStatus: appeal.status,
            toStatus: AppealStatus.RETURNED_FOR_INFORMATION,
            reason: message.trim(),
            isInternal: false,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: AuditAction.APPEAL_INFO_REQUESTED,
            entityType: AuditEntityType.APPEAL,
            entityId: appeal.id,
            metadata: { infoRequestId: req.id },
          },
        });

        return { studentUserId: appeal.studentUserId, infoRequestId: req.id };
      },
    );

    if (studentUserId) {
      await sendAppealNotificationOnce({
        appealId,
        recipientId: studentUserId,
        eventKey: `info_requested:${infoRequestId}`,
        type: NotificationType.APPEAL_INFO_REQUESTED,
        title: "Additional information requested for your appeal",
        message: message.trim(),
        href: "/dashboard/student/appeals",
      });
    }

    return loadMappedDetail(appealId);
  },

  async assignCommittee(
    actor: AppealActor,
    appealId: string,
    committeeUserId: string,
    reason?: string,
  ) {
    const committee = await prisma.user.findFirst({
      where: {
        id: committeeUserId,
        role: UserRole.EXAMINER_COMMITTEE,
        isActive: true,
      },
      select: { id: true, firstName: true, lastName: true },
    });
    if (!committee) {
      throw new NotFoundError("Active Examiner Committee user not found.");
    }

    const { studentUserId, assignedAt } = await prisma.$transaction(
      async (tx) => {
        const appeal = await tx.appeal.findUnique({ where: { id: appealId } });
        if (!appeal) throw new NotFoundError("Appeal not found.");
        if (
          appeal.status !== AppealStatus.SUBMITTED &&
          appeal.status !== AppealStatus.UNDER_REVIEW
        ) {
          throw new ConflictError(
            "Only submitted or under-review appeals can be assigned to an Examiner Committee.",
          );
        }

        const now = new Date();
        await tx.appeal.update({
          where: { id: appeal.id },
          data: {
            assignedCommitteeUserId: committee.id,
            assignedById: actor.userId,
            assignedAt: now,
            status: AppealStatus.UNDER_REVIEW,
          },
        });

        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.COMMITTEE_ASSIGNED,
            fromStatus: appeal.status,
            toStatus: AppealStatus.UNDER_REVIEW,
            reason: reason?.trim() || null,
            newState: {
              committeeUserId: committee.id,
              committeeName: `${committee.firstName} ${committee.lastName}`.trim(),
            },
            isInternal: false,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: AuditAction.APPEAL_COMMITTEE_ASSIGNED,
            entityType: AuditEntityType.APPEAL,
            entityId: appeal.id,
            metadata: { committeeUserId: committee.id },
          },
        });

        return { studentUserId: appeal.studentUserId, assignedAt: now };
      },
    );

    if (studentUserId) {
      await sendAppealNotificationOnce({
        appealId,
        recipientId: studentUserId,
        eventKey: `assigned:${committee.id}:${assignedAt.getTime()}`,
        type: NotificationType.APPEAL_ASSIGNED,
        title: "Appeal assigned to Examiner Committee",
        message: "Your appeal has been assigned to an Examiner Committee for independent review.",
        href: "/dashboard/student/appeals",
      });
    }

    return loadMappedDetail(appealId);
  },

  async requestAnotherReview(
    actor: AppealActor,
    appealId: string,
    reason: string,
  ) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({ where: { id: appealId } });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (!appeal.assignedCommitteeUserId) {
        throw new ConflictError("Assign an Examiner Committee before requesting a re-review.");
      }
      if (appeal.status === AppealStatus.CLOSED) {
        throw new ConflictError("Reopen the closed appeal before requesting another review.");
      }

      await tx.appeal.update({
        where: { id: appeal.id },
        data: { status: AppealStatus.UNDER_REVIEW },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.REVIEW_REQUESTED,
          fromStatus: appeal.status,
          toStatus: AppealStatus.UNDER_REVIEW,
          reason: reason.trim(),
          isInternal: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_REVIEW_REQUESTED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: { reason: reason.trim() },
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async assignIndependentReviewer(
    actor: AppealActor,
    appealId: string,
    reviewerUserId: string,
    reason: string,
  ) {
    const reviewer = await prisma.user.findFirst({
      where: {
        id: reviewerUserId,
        role: { in: [UserRole.EXAMINER_COMMITTEE, UserRole.ADVISOR] },
        isActive: true,
      },
      select: { id: true, firstName: true, lastName: true },
    });
    if (!reviewer) {
      throw new NotFoundError("Active authorized reviewer not found.");
    }

    const detail = await loadMappedDetail(appealId);
    if (isAdvisorConflictOfInterest(detail.originalAdvisorUserId, reviewer.id)) {
      throw new ConflictError(
        "Conflict of interest: the original advisor cannot be assigned as the independent reviewer.",
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.appeal.update({
        where: { id: appealId },
        data: { independentReviewerUserId: reviewer.id },
      });

      await tx.appealHistory.create({
        data: {
          appealId,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.INDEPENDENT_REVIEWER_ASSIGNED,
          reason: reason.trim(),
          newState: {
            reviewerUserId: reviewer.id,
            reviewerName: `${reviewer.firstName} ${reviewer.lastName}`.trim(),
          },
          isInternal: true,
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async saveInternalNotes(
    actor: AppealActor,
    appealId: string,
    notes: string,
  ) {
    const existing = await prisma.appeal.findUnique({ where: { id: appealId } });
    if (!existing) throw new NotFoundError("Appeal not found.");

    await prisma.appeal.update({
      where: { id: appealId },
      data: { departmentHeadInternalNotes: notes.trim() || null },
    });

    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: AuditAction.APPEAL_REVIEW_REQUESTED,
        entityType: AuditEntityType.APPEAL,
        entityId: appealId,
        metadata: { action: "INTERNAL_NOTES_UPDATED" },
      },
    });

    return loadMappedDetail(appealId);
  },

  async submitAdvisorClarification(
    actor: AppealActor,
    appealId: string,
    clarification: string,
  ) {
    const detail = await loadMappedDetail(appealId);
    if (detail.originalAdvisorUserId !== actor.userId) {
      throw new ForbiddenError(
        "Only the group's original advisor can submit an advisor clarification for this appeal.",
      );
    }
    const advisorComp = detail.components.find(
      (c) => c.componentType === AppealComponentType.ADVISOR_EVALUATION,
    );
    if (!advisorComp) {
      throw new ConflictError("This appeal does not challenge Advisor Evaluation.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.appealComponent.update({
        where: { id: advisorComp.id },
        data: {
          advisorClarification: clarification.trim(),
          advisorClarificationById: actor.userId,
          advisorClarificationAt: new Date(),
        },
      });

      await tx.appealHistory.create({
        data: {
          appealId,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.ADVISOR_CLARIFICATION_ADDED,
          reason: clarification.trim(),
          isInternal: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_ADVISOR_CLARIFICATION,
          entityType: AuditEntityType.APPEAL,
          entityId: appealId,
          metadata: { appealComponentId: advisorComp.id },
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async submitCommitteeReview(
    actor: AppealActor,
    appealId: string,
    input: {
      overallRecommendation: AppealOverallRecommendation;
      overallSummary: string;
      studentVisibleSummary?: string | undefined;
      components: Array<{
        appealComponentId: string;
        finding: string;
        recommendation: AppealComponentDecisionType;
        recommendedMark?: number | undefined;
        recommendedCriteria?: AdvisorCriteriaUpdate | undefined;
        internalNotes?: string | undefined;
      }>;
    },
  ) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({
        where: { id: appealId },
        include: { components: true, reviews: { orderBy: { versionNumber: "desc" }, take: 1 } },
      });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (appeal.assignedCommitteeUserId !== actor.userId) {
        throw new ForbiddenError(
          "You can only submit reviews for appeals assigned to your committee.",
        );
      }
      if (appeal.status !== AppealStatus.UNDER_REVIEW) {
        throw new ConflictError("Reviews can only be submitted while the appeal is under review.");
      }

      const compMap = new Map(appeal.components.map((c) => [c.id, c]));
      if (input.components.length !== appeal.components.length) {
        throw new BadRequestError(
          "Provide an independent finding and recommendation for every challenged component.",
        );
      }
      for (const rc of input.components) {
        const comp = compMap.get(rc.appealComponentId);
        if (!comp) {
          throw new BadRequestError("Invalid appeal component referenced in review.");
        }
        if (!isValidComponentMark(comp.componentType, rc.recommendedMark)) {
          throw new BadRequestError(
            `Recommended mark for ${comp.componentType} exceeds allowed range.`,
          );
        }
      }

      const nextVersion = (appeal.reviews[0]?.versionNumber ?? 0) + 1;

      await tx.appealReview.create({
        data: {
          appealId: appeal.id,
          reviewerId: actor.userId,
          versionNumber: nextVersion,
          overallRecommendation: input.overallRecommendation,
          overallSummary: input.overallSummary.trim(),
          studentVisibleSummary: input.studentVisibleSummary?.trim() || null,
          components: {
            create: input.components.map((rc) => ({
              appealComponentId: rc.appealComponentId,
              finding: rc.finding.trim(),
              recommendation: rc.recommendation,
              recommendedMark: rc.recommendedMark ?? null,
              ...(rc.recommendedCriteria
                ? {
                    recommendedCriteria:
                      rc.recommendedCriteria as unknown as Prisma.InputJsonObject,
                  }
                : {}),
              internalNotes: rc.internalNotes?.trim() || null,
            })),
          },
        },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.REVIEW_SUBMITTED,
          fromStatus: appeal.status,
          toStatus: appeal.status,
          newState: {
            versionNumber: nextVersion,
            overallRecommendation: input.overallRecommendation,
          },
          isInternal: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_REVIEW_SUBMITTED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: {
            versionNumber: nextVersion,
            overallRecommendation: input.overallRecommendation,
          },
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async recordComponentDecisions(
    actor: AppealActor,
    appealId: string,
    decisions: Array<{
      appealComponentId: string;
      decision: AppealComponentDecisionType;
      reason: string;
      revisedMark?: number | undefined;
      revisedCriteria?: AdvisorCriteriaUpdate | undefined;
    }>,
  ) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({
        where: { id: appealId },
        include: { components: true },
      });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (appeal.status === AppealStatus.CLOSED) {
        throw new ConflictError("Reopen the appeal before modifying component decisions.");
      }

      const compMap = new Map(appeal.components.map((c) => [c.id, c]));

      for (const item of decisions) {
        const comp = compMap.get(item.appealComponentId);
        if (!comp) {
          throw new BadRequestError("Component does not belong to this appeal.");
        }
        if (!isValidComponentMark(comp.componentType, item.revisedMark)) {
          throw new BadRequestError(
            `Revised mark for ${comp.componentType} exceeds allowed range.`,
          );
        }

        const now = new Date();
        await tx.appealComponent.update({
          where: { id: comp.id },
          data: {
            decision: item.decision,
            decisionReason: item.reason.trim(),
            revisedMark:
              item.decision === AppealComponentDecisionType.ACCEPTED
                ? item.revisedMark ?? comp.originalMark
                : null,
            ...(item.decision === AppealComponentDecisionType.ACCEPTED &&
            item.revisedCriteria
              ? {
                  revisedCriteria:
                    item.revisedCriteria as unknown as Prisma.InputJsonObject,
                }
              : {}),
            decidedById: actor.userId,
            decidedAt: now,
          },
        });

        await tx.appealComponentDecisionHistory.create({
          data: {
            appealId: appeal.id,
            appealComponentId: comp.id,
            decidedById: actor.userId,
            decision: item.decision,
            reason: item.reason.trim(),
            revisedMark:
              item.decision === AppealComponentDecisionType.ACCEPTED
                ? item.revisedMark ?? null
                : null,
            ...(item.decision === AppealComponentDecisionType.ACCEPTED &&
            item.revisedCriteria
              ? {
                  revisedCriteria:
                    item.revisedCriteria as unknown as Prisma.InputJsonObject,
                }
              : {}),
          },
        });

        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.COMPONENT_DECIDED,
            reason: item.reason.trim(),
            newState: {
              componentType: comp.componentType,
              decision: item.decision,
              revisedMark:
                item.decision === AppealComponentDecisionType.ACCEPTED
                  ? item.revisedMark ?? null
                  : null,
            },
            isInternal: true,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_COMPONENT_DECIDED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: { count: decisions.length },
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async executeModule10Correction(actor: AppealActor, appealId: string) {
    const appeal = await prisma.appeal.findUnique({
      where: { id: appealId },
      include: { components: true },
    });
    if (!appeal) throw new NotFoundError("Appeal not found.");
    if (!appeal.finalResultId) {
      throw new ConflictError("Appeal is not linked to a published Module 10 result.");
    }

    const accepted = appeal.components.filter(
      (c) => c.decision === AppealComponentDecisionType.ACCEPTED,
    );
    if (accepted.length === 0) {
      return loadMappedDetail(appealId);
    }

    let documentationMark: number | undefined;
    let implementationMark: number | undefined;
    let proposalMark: number | undefined;
    let individualMark: number | undefined;
    let advisorCriteria: AdvisorCriteriaUpdate | undefined;

    for (const comp of accepted) {
      const mark = comp.revisedMark !== null ? Number(comp.revisedMark) : undefined;
      switch (comp.componentType) {
        case AppealComponentType.DOCUMENTATION:
          documentationMark = mark;
          break;
        case AppealComponentType.IMPLEMENTATION:
          implementationMark = mark;
          break;
        case AppealComponentType.PROPOSAL:
          proposalMark = mark;
          break;
        case AppealComponentType.ADVISOR_EVALUATION:
          individualMark = mark;
          advisorCriteria = toAdvisorCriteriaUpdate(comp.revisedCriteria);
          break;
      }
    }

    await prisma.appeal.update({
      where: { id: appeal.id },
      data: { correctionStatus: AppealCorrectionStatus.PENDING, correctionError: null },
    });

    try {
      const correction = await applyAppealResultCorrection(
        {
          finalResultId: appeal.finalResultId,
          appealId: appeal.id,
          reason:
            appeal.finalDecisionExplanation?.trim() ||
            `Approved appeal correction (${appeal.referenceCode ?? appeal.id})`,
          documentationMark,
          implementationMark,
          proposalMark,
          individualMark,
          advisorCriteria,
        },
        { userId: actor.userId, role: actor.role },
      );

      await prisma.$transaction(async (tx) => {
        await tx.appeal.update({
          where: { id: appeal.id },
          data: {
            correctionStatus: AppealCorrectionStatus.COMPLETED,
            correctionReferenceId: correction.historyEntryId,
            correctionResultVersion: correction.resultVersion,
            correctionCompletedAt: new Date(),
            correctionError: null,
          },
        });

        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.CORRECTION_COMPLETED,
            newState: {
              historyEntryId: correction.historyEntryId,
              resultVersion: correction.resultVersion,
              newTotal: correction.newSnapshot.totalMark,
            },
            isInternal: false,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: AuditAction.APPEAL_CORRECTION_COMPLETED,
            entityType: AuditEntityType.APPEAL,
            entityId: appeal.id,
            metadata: {
              historyEntryId: correction.historyEntryId,
              resultVersion: correction.resultVersion,
            },
          },
        });
      });

      if (appeal.studentUserId) {
        await sendAppealNotificationOnce({
          appealId: appeal.id,
          recipientId: appeal.studentUserId,
          eventKey: `correction_completed:${correction.resultVersion}`,
          type: NotificationType.APPEAL_CORRECTION_COMPLETED,
          title: "Result correction completed",
          message:
            "Module 10 has confirmed and published the corrected result following your appeal.",
          href: "/dashboard/student/results",
        });
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Module 10 correction failed";
      await prisma.$transaction(async (tx) => {
        await tx.appeal.update({
          where: { id: appeal.id },
          data: {
            correctionStatus: AppealCorrectionStatus.FAILED,
            correctionError: msg,
          },
        });
        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.CORRECTION_FAILED,
            reason: msg,
            isInternal: true,
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: AuditAction.APPEAL_CORRECTION_FAILED,
            entityType: AuditEntityType.APPEAL,
            entityId: appeal.id,
            metadata: { error: msg },
          },
        });
      });
    }

    return loadMappedDetail(appealId);
  },

  async finalizeDecision(
    actor: AppealActor,
    appealId: string,
    explanation: string,
  ) {
    const { finalStatus, studentUserId, decidedAt, needsCorrection } =
      await prisma.$transaction(async (tx) => {
        const appeal = await tx.appeal.findUnique({
          where: { id: appealId },
          include: { components: true },
        });
        if (!appeal) throw new NotFoundError("Appeal not found.");
        if (appeal.status === AppealStatus.CLOSED) {
          throw new ConflictError("Reopen the appeal before recording a new decision.");
        }

        const undecided = appeal.components.filter((c) => !c.decision);
        if (undecided.length > 0) {
          throw new ConflictError(
            "Record an independent decision and reason for every challenged component before finalizing.",
          );
        }

        const decisions = appeal.components.map(
          (c) => c.decision as AppealComponentDecisionType,
        );
        const status = deriveFinalAppealStatus(decisions);
        const needsCorr =
          status === AppealStatus.APPROVED ||
          status === AppealStatus.PARTIALLY_APPROVED;
        const now = new Date();

        await tx.appeal.update({
          where: { id: appeal.id },
          data: {
            status,
            finalDecisionExplanation: explanation.trim(),
            decidedById: actor.userId,
            decidedAt: now,
            correctionStatus: needsCorr
              ? AppealCorrectionStatus.PENDING
              : AppealCorrectionStatus.NOT_REQUIRED,
          },
        });

        await tx.appealHistory.create({
          data: {
            appealId: appeal.id,
            actorId: actor.userId,
            actorRole: actor.role,
            action: AppealHistoryAction.FINAL_DECISION_RECORDED,
            fromStatus: appeal.status,
            toStatus: status,
            reason: explanation.trim(),
            isInternal: false,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: AuditAction.APPEAL_DECIDED,
            entityType: AuditEntityType.APPEAL,
            entityId: appeal.id,
            metadata: { status, needsCorrection: needsCorr },
          },
        });

        return {
          finalStatus: status,
          studentUserId: appeal.studentUserId,
          decidedAt: now,
          needsCorrection: needsCorr,
        };
      });

    if (studentUserId) {
      const label =
        finalStatus === AppealStatus.APPROVED
          ? "approved"
          : finalStatus === AppealStatus.PARTIALLY_APPROVED
            ? "partially approved"
            : "rejected";
      await sendAppealNotificationOnce({
        appealId,
        recipientId: studentUserId,
        eventKey: `decision:${finalStatus}:${decidedAt.getTime()}`,
        type: NotificationType.APPEAL_DECISION,
        title: `Appeal ${label}`,
        message: `Your result appeal has been ${label}. ${explanation.trim()}`,
        href: "/dashboard/student/appeals",
      });
    }

    if (needsCorrection) {
      return appealWorkflowService.executeModule10Correction(actor, appealId);
    }

    return loadMappedDetail(appealId);
  },

  async closeAppeal(actor: AppealActor, appealId: string, reason?: string) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({ where: { id: appealId } });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      const closable =
        appeal.status === AppealStatus.APPROVED ||
        appeal.status === AppealStatus.PARTIALLY_APPROVED ||
        appeal.status === AppealStatus.REJECTED;
      if (!closable) {
        throw new ConflictError(
          "Only completed appeals (APPROVED, PARTIALLY_APPROVED, or REJECTED) can be manually closed.",
        );
      }

      const now = new Date();
      await tx.appeal.update({
        where: { id: appeal.id },
        data: {
          status: AppealStatus.CLOSED,
          closedById: actor.userId,
          closedAt: now,
          closureReason: reason?.trim() || "Manually closed after completion.",
        },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.CLOSED,
          fromStatus: appeal.status,
          toStatus: AppealStatus.CLOSED,
          reason: reason?.trim() || "Manually closed after completion.",
          isInternal: false,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_CLOSED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: { fromStatus: appeal.status, reason: reason?.trim() ?? null },
        },
      });
    });

    return loadMappedDetail(appealId);
  },

  async reopenAppeal(actor: AppealActor, appealId: string, reason: string) {
    await prisma.$transaction(async (tx) => {
      const appeal = await tx.appeal.findUnique({ where: { id: appealId } });
      if (!appeal) throw new NotFoundError("Appeal not found.");
      if (appeal.status !== AppealStatus.CLOSED) {
        throw new ConflictError("Only manually closed appeals can be reopened.");
      }

      await tx.appeal.update({
        where: { id: appeal.id },
        data: {
          status: AppealStatus.UNDER_REVIEW,
          reopenCount: { increment: 1 },
        },
      });

      await tx.appealHistory.create({
        data: {
          appealId: appeal.id,
          actorId: actor.userId,
          actorRole: actor.role,
          action: AppealHistoryAction.REOPENED,
          fromStatus: AppealStatus.CLOSED,
          toStatus: AppealStatus.UNDER_REVIEW,
          reason: reason.trim(),
          previousState: {
            closedAt: appeal.closedAt?.toISOString() ?? null,
            closedById: appeal.closedById,
            closureReason: appeal.closureReason,
          },
          newState: {
            status: AppealStatus.UNDER_REVIEW,
            reopenCount: appeal.reopenCount + 1,
          },
          isInternal: false,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: AuditAction.APPEAL_REOPENED,
          entityType: AuditEntityType.APPEAL,
          entityId: appeal.id,
          metadata: { reason: reason.trim(), reopenCount: appeal.reopenCount + 1 },
        },
      });
    });

    return loadMappedDetail(appealId);
  },
};
