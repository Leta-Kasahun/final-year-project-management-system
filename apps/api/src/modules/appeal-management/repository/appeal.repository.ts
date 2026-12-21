import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { APPEAL_COMPONENT_LABEL } from "../constants/appeal.constants.js";
import type {
  AppealDetailDto,
  AppealDocumentDto,
  AppealSummaryDto,
  ResultSnapshotData,
} from "../types/appeal.types.js";
import { parseAdvisorCriteriaSnapshot } from "../services/appeal-rules.util.js";

export const userSummarySelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  studentId: true,
  role: true,
} satisfies Prisma.UserSelect;

export const appealSummaryInclude = {
  student: {
    select: {
      id: true,
      user: { select: userSummarySelect },
    },
  },
  group: {
    select: {
      id: true,
      name: true,
    },
  },
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  finalResult: {
    select: {
      id: true,
      defenseRecord: {
        select: {
          approvedTitle: { select: { title: true } },
        },
      },
    },
  },
  assignedCommittee: { select: userSummarySelect },
  components: {
    select: { componentType: true },
    orderBy: { componentType: "asc" },
  },
  _count: {
    select: {
      documents: true,
      reviews: true,
    },
  },
} satisfies Prisma.AppealInclude;

export const appealDetailInclude = {
  student: {
    select: {
      id: true,
      user: { select: userSummarySelect },
    },
  },
  group: {
    select: {
      id: true,
      name: true,
      advisorAssignments: {
        where: { endedAt: null },
        orderBy: { assignedAt: "desc" },
        take: 1,
        select: {
          advisor: {
            select: {
              id: true,
              user: { select: userSummarySelect },
            },
          },
        },
      },
    },
  },
  academicCycle: {
    select: {
      id: true,
      name: true,
    },
  },
  finalResult: {
    select: {
      id: true,
      documentationMark: true,
      implementationMark: true,
      proposalMark: true,
      individualMark: true,
      totalMark: true,
      resultVersion: true,
      publishedAt: true,
      advisorEvaluationSnapshot: true,
      advisorEvaluation: {
        select: {
          advisor: {
            select: {
              user: { select: userSummarySelect },
            },
          },
        },
      },
      defenseRecord: {
        select: {
          approvedTitle: { select: { title: true } },
        },
      },
    },
  },
  assignedCommittee: { select: userSummarySelect },
  independentReviewer: { select: userSummarySelect },
  decidedBy: { select: userSummarySelect },
  closedBy: { select: userSummarySelect },
  components: {
    orderBy: { componentType: "asc" },
    include: {
      advisorClarificationBy: { select: userSummarySelect },
      decidedBy: { select: userSummarySelect },
    },
  },
  documents: {
    orderBy: { createdAt: "asc" },
    include: {
      uploadedBy: { select: userSummarySelect },
    },
  },
  infoRequests: {
    orderBy: { requestedAt: "desc" },
    include: {
      requestedBy: { select: userSummarySelect },
      documents: {
        orderBy: { createdAt: "asc" },
        include: {
          uploadedBy: { select: userSummarySelect },
        },
      },
    },
  },
  reviews: {
    orderBy: { versionNumber: "desc" },
    include: {
      reviewer: { select: userSummarySelect },
      components: {
        include: {
          appealComponent: { select: { componentType: true } },
        },
      },
    },
  },
  componentDecisions: {
    orderBy: { createdAt: "desc" },
    include: {
      decidedBy: { select: userSummarySelect },
      appealComponent: { select: { componentType: true } },
    },
  },
  history: {
    orderBy: { createdAt: "desc" },
    include: {
      actor: { select: userSummarySelect },
    },
  },
} satisfies Prisma.AppealInclude;

export type AppealSummaryRow = Prisma.AppealGetPayload<{
  include: typeof appealSummaryInclude;
}>;

export type AppealDetailRow = Prisma.AppealGetPayload<{
  include: typeof appealDetailInclude;
}>;

function fullName(
  user: { firstName: string; lastName: string } | null | undefined,
): string {
  if (!user) return "";
  return `${user.firstName} ${user.lastName}`.trim();
}

function toNum(val: Prisma.Decimal | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  return Number(val);
}

function toRecordNum(val: unknown): Record<string, number> | null {
  if (!val || typeof val !== "object" || Array.isArray(val)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = v;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function mapDocument(doc: AppealDetailRow["documents"][number]): AppealDocumentDto {
  return {
    id: doc.id,
    context: doc.context,
    infoRequestId: doc.infoRequestId,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    uploadedByName: fullName(doc.uploadedBy),
    createdAt: doc.createdAt.toISOString(),
  };
}

export function mapAppealSummary(row: AppealSummaryRow): AppealSummaryDto {
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    status: row.status,
    studentName: fullName(row.student.user),
    studentUniversityId: row.student.user.studentId,
    groupId: row.groupId,
    groupName: row.group?.name ?? null,
    academicCycleName: row.academicCycle?.name ?? null,
    projectTitle: row.finalResult?.defenseRecord.approvedTitle?.title ?? null,
    finalResultId: row.finalResultId,
    challengedComponents: row.components.map((c) => c.componentType),
    documentCount: row._count.documents,
    reviewCount: row._count.reviews,
    assignedCommitteeId: row.assignedCommitteeUserId,
    assignedCommitteeName: row.assignedCommittee
      ? fullName(row.assignedCommittee)
      : null,
    correctionStatus: row.correctionStatus,
    resultPublishedAt: row.resultPublishedAt?.toISOString() ?? null,
    deadlineAt: row.deadlineAt?.toISOString() ?? null,
    reopenCount: row.reopenCount,
    submittedAt: row.submittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapAppealDetail(row: AppealDetailRow): AppealDetailDto {
  const originalAdvisor =
    row.finalResult?.advisorEvaluation?.advisor?.user ??
    row.group?.advisorAssignments[0]?.advisor?.user ??
    null;

  const currentResultSnapshot: ResultSnapshotData | null = row.finalResult
    ? {
        finalResultId: row.finalResult.id,
        documentationMark: toNum(row.finalResult.documentationMark),
        implementationMark: toNum(row.finalResult.implementationMark),
        proposalMark: toNum(row.finalResult.proposalMark),
        individualMark: toNum(row.finalResult.individualMark),
        totalMark: toNum(row.finalResult.totalMark),
        resultVersion: row.finalResult.resultVersion,
        publishedAt: row.finalResult.publishedAt?.toISOString() ?? null,
        advisorEvaluationSnapshot: parseAdvisorCriteriaSnapshot(
          row.finalResult.advisorEvaluationSnapshot,
        ),
      }
    : null;

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    status: row.status,
    studentName: fullName(row.student.user),
    studentUniversityId: row.student.user.studentId,
    groupId: row.groupId,
    groupName: row.group?.name ?? null,
    academicCycleName: row.academicCycle?.name ?? null,
    projectTitle: row.finalResult?.defenseRecord.approvedTitle?.title ?? null,
    finalResultId: row.finalResultId,
    challengedComponents: row.components.map((c) => c.componentType),
    documentCount: row.documents.length,
    reviewCount: row.reviews.length,
    assignedCommitteeId: row.assignedCommitteeUserId,
    assignedCommitteeName: row.assignedCommittee
      ? fullName(row.assignedCommittee)
      : null,
    correctionStatus: row.correctionStatus,
    resultPublishedAt: row.resultPublishedAt?.toISOString() ?? null,
    deadlineAt: row.deadlineAt?.toISOString() ?? null,
    reopenCount: row.reopenCount,
    submittedAt: row.submittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    studentConfirmedAccuracy: row.studentConfirmedAccuracy,
    originalResultSnapshot:
      (row.originalResultSnapshot as unknown as ResultSnapshotData | null) ?? null,
    currentResultSnapshot,
    independentReviewerId: row.independentReviewerUserId,
    independentReviewerName: row.independentReviewer
      ? fullName(row.independentReviewer)
      : null,
    originalAdvisorUserId: originalAdvisor?.id ?? null,
    originalAdvisorName: originalAdvisor ? fullName(originalAdvisor) : null,
    departmentHeadInternalNotes: row.departmentHeadInternalNotes,
    finalDecisionExplanation: row.finalDecisionExplanation,
    decidedByName: row.decidedBy ? fullName(row.decidedBy) : null,
    decidedAt: row.decidedAt?.toISOString() ?? null,
    correctionReferenceId: row.correctionReferenceId,
    correctionResultVersion: row.correctionResultVersion,
    correctionCompletedAt: row.correctionCompletedAt?.toISOString() ?? null,
    correctionError: row.correctionError,
    closedByName: row.closedBy ? fullName(row.closedBy) : null,
    closedAt: row.closedAt?.toISOString() ?? null,
    closureReason: row.closureReason,
    components: row.components.map((c) => ({
      id: c.id,
      componentType: c.componentType,
      label: APPEAL_COMPONENT_LABEL[c.componentType],
      maxMark: Number(c.maxMark),
      originalMark: toNum(c.originalMark),
      explanation: c.explanation,
      advisorCriteria: c.advisorCriteria,
      originalCriteriaSnapshot: toRecordNum(c.originalCriteriaSnapshot),
      advisorClarification: c.advisorClarification,
      advisorClarificationByName: c.advisorClarificationBy
        ? fullName(c.advisorClarificationBy)
        : null,
      advisorClarificationAt: c.advisorClarificationAt?.toISOString() ?? null,
      decision: c.decision,
      decisionReason: c.decisionReason,
      revisedMark: toNum(c.revisedMark),
      revisedCriteria: toRecordNum(c.revisedCriteria),
      decidedByName: c.decidedBy ? fullName(c.decidedBy) : null,
      decidedAt: c.decidedAt?.toISOString() ?? null,
    })),
    documents: row.documents.map(mapDocument),
    infoRequests: row.infoRequests.map((ir) => ({
      id: ir.id,
      message: ir.message,
      requestedByName: fullName(ir.requestedBy),
      requestedAt: ir.requestedAt.toISOString(),
      studentResponse: ir.studentResponse,
      respondedAt: ir.respondedAt?.toISOString() ?? null,
      documents: ir.documents.map(mapDocument),
    })),
    reviews: row.reviews.map((r) => ({
      id: r.id,
      versionNumber: r.versionNumber,
      reviewerName: fullName(r.reviewer),
      overallRecommendation: r.overallRecommendation,
      overallSummary: r.overallSummary,
      studentVisibleSummary: r.studentVisibleSummary,
      submittedAt: r.submittedAt.toISOString(),
      components: r.components.map((rc) => ({
        id: rc.id,
        appealComponentId: rc.appealComponentId,
        componentType: rc.appealComponent.componentType,
        finding: rc.finding,
        recommendation: rc.recommendation,
        recommendedMark: toNum(rc.recommendedMark),
        recommendedCriteria: toRecordNum(rc.recommendedCriteria),
        internalNotes: rc.internalNotes,
      })),
    })),
    componentDecisionHistory: row.componentDecisions.map((d) => ({
      id: d.id,
      appealComponentId: d.appealComponentId,
      componentType: d.appealComponent.componentType,
      decidedByName: fullName(d.decidedBy),
      decision: d.decision,
      reason: d.reason,
      revisedMark: toNum(d.revisedMark),
      revisedCriteria: toRecordNum(d.revisedCriteria),
      createdAt: d.createdAt.toISOString(),
    })),
    history: row.history.map((h) => ({
      id: h.id,
      action: h.action,
      actorName: fullName(h.actor),
      actorRole: h.actorRole,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      previousState: h.previousState,
      newState: h.newState,
      isInternal: h.isInternal,
      createdAt: h.createdAt.toISOString(),
    })),
  };
}

export const appealRepository = {
  async findDetailById(appealId: string) {
    return prisma.appeal.findUnique({
      where: { id: appealId },
      include: appealDetailInclude,
    });
  },

  async findManyPaginated(
    where: Prisma.AppealWhereInput,
    page: number,
    limit: number,
  ) {
    const [rows, total] = await Promise.all([
      prisma.appeal.findMany({
        where,
        orderBy: { submittedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: appealSummaryInclude,
      }),
      prisma.appeal.count({ where }),
    ]);

    return {
      items: rows.map(mapAppealSummary),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },
};
