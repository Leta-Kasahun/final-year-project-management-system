import {
  WeeklyReportStatus,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import {
  AuditAction,
  AuditEntityType,
  ConflictError,
} from "../../../shared/index.js";
import type {
  CreateWeeklyReportInput,
  ListWeeklyReportsQuery,
} from "../schemas/index.js";
import type { SupervisionActorContext } from "../types/index.js";
import { writeSupervisionAudit } from "./audit.writer.js";
import {
  supervisionEvaluationSelect,
  supervisionReportDetailSelect,
  supervisionReportSummarySelect,
} from "./supervision.selects.js";

function buildListWhere(
  query: ListWeeklyReportsQuery,
  advisorId?: string,
): Prisma.WeeklyReportWhereInput {  const where: Prisma.WeeklyReportWhereInput = {
    ...(advisorId ? { advisorId } : {}),
  };

  if (query.groupId) where.groupId = query.groupId;
  if (query.cycleId) where.academicCycleId = query.cycleId;
  if (query.reportingWeek) where.reportingWeek = query.reportingWeek;
  if (query.status) where.status = query.status;
  if (query.advisorUserId) {
    where.advisor = { user: { id: query.advisorUserId } };
  }
  if (query.search) {
    where.OR = [
      { group: { name: { contains: query.search, mode: "insensitive" } } },
      {
        advisor: {
          user: {
            OR: [
              { firstName: { contains: query.search, mode: "insensitive" } },
              { lastName: { contains: query.search, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  return where;
}

export interface EvaluationUpsertData {
  readonly studentId: string;
  readonly completedWork: string | null;
  readonly incompleteWork: string | null;
  readonly accomplishments: string | null;
  readonly challenges: string | null;
  readonly rating: number | null;
  readonly feedback: string;
  readonly comments: string | null;
}

export const weeklyReportRepository = {
  findById(reportId: string) {
    return prisma.weeklyReport.findUnique({
      where: { id: reportId },
      select: supervisionReportDetailSelect,
    });
  },

  findByGroup(groupId: string) {
    return prisma.weeklyReport.findMany({
      where: { groupId },
      orderBy: [{ reportingWeek: "desc" }, { createdAt: "desc" }],
      select: supervisionReportSummarySelect,
    });
  },

  findExistingForWeek(
    groupId: string,
    reportingWeek: number,
    excludeReportId?: string,
  ) {
    return prisma.weeklyReport.findFirst({
      where: {
        groupId,
        reportingWeek,
        ...(excludeReportId ? { id: { not: excludeReportId } } : {}),
      },
      select: { id: true, reportingWeek: true },
    });
  },

  async list(query: ListWeeklyReportsQuery, advisorId?: string) {
    const where = buildListWhere(query, advisorId);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.weeklyReport.findMany({
        where,
        select: supervisionReportSummarySelect,
        orderBy: [
          { reportingWeek: "desc" },
          { submittedAt: "desc" },
          { createdAt: "desc" },
        ],
        skip,
        take: query.limit,
      }),
      prisma.weeklyReport.count({ where }),
    ]);

    return { items, total };
  },

  async countByStatusForAdvisor(advisorId: string) {
    const grouped = await prisma.weeklyReport.groupBy({
      by: ["status"],
      where: { advisorId },
      _count: { _all: true },
    });
    const counts = new Map(
      grouped.map((item) => [item.status, item._count._all]),
    );
    return {
      draft: counts.get(WeeklyReportStatus.DRAFT) ?? 0,
      submitted: counts.get(WeeklyReportStatus.SUBMITTED) ?? 0,
      reviewed: counts.get(WeeklyReportStatus.REVIEWED) ?? 0,
    };
  },

  createDraft(
    advisorId: string,
    academicCycleId: string,
    input: CreateWeeklyReportInput,
    ctx: SupervisionActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      const report = await tx.weeklyReport.create({
        data: {
          groupId: input.groupId,
          advisorId,
          academicCycleId,
          reportingWeek: input.reportingWeek,
          ...(input.periodStart
            ? { periodStart: new Date(input.periodStart) }
            : {}),
          ...(input.periodEnd ? { periodEnd: new Date(input.periodEnd) } : {}),
          ...(input.accomplishments
            ? { accomplishments: input.accomplishments }
            : {}),
          ...(input.incompleteWork
            ? { incompleteWork: input.incompleteWork }
            : {}),
          ...(input.challenges ? { challenges: input.challenges } : {}),
          ...(input.recommendations
            ? { recommendations: input.recommendations }
            : {}),
          ...(input.overallAssessment
            ? { overallAssessment: input.overallAssessment }
            : {}),
          ...(input.overallProgress
            ? { overallProgress: input.overallProgress }
            : {}),
        },
        select: { id: true },
      });

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.WEEKLY_REPORT_CREATED,
        entityType: AuditEntityType.WEEKLY_REPORT,
        entityId: report.id,
        metadata: {
          groupId: input.groupId,
          reportingWeek: input.reportingWeek,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.weeklyReport.findUniqueOrThrow({
        where: { id: report.id },
        select: supervisionReportDetailSelect,
      });
    });
  },

  updateDraft(
    reportId: string,
    advisorId: string,
    data: Prisma.WeeklyReportUpdateManyMutationInput,
    ctx: SupervisionActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      const result = await tx.weeklyReport.updateMany({
        where: {
          id: reportId,
          advisorId,
          status: WeeklyReportStatus.DRAFT,
        },
        data,
      });

      if (result.count === 0) {
        throw new ConflictError(
          "Only the assigned advisor can update a draft report",
        );
      }

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.WEEKLY_REPORT_UPDATED,
        entityType: AuditEntityType.WEEKLY_REPORT,
        entityId: reportId,
        metadata: {
          fields: Object.keys(data),
          advisorId,
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.weeklyReport.findUniqueOrThrow({
        where: { id: reportId },
        select: supervisionReportDetailSelect,
      });
    });
  },

  submit(reportId: string, advisorId: string, ctx: SupervisionActorContext) {
    return prisma.$transaction(async (tx) => {
      const result = await tx.weeklyReport.updateMany({
        where: {
          id: reportId,
          advisorId,
          status: WeeklyReportStatus.DRAFT,
        },
        data: {
          status: WeeklyReportStatus.SUBMITTED,
          submittedAt: new Date(),
        },
      });

      if (result.count === 0) {
        throw new ConflictError(
          "Only a draft report owned by the assigned advisor can be submitted",
        );
      }

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.WEEKLY_REPORT_SUBMITTED,
        entityType: AuditEntityType.WEEKLY_REPORT,
        entityId: reportId,
        metadata: { advisorId, departmentHeadNotificationQueued: true },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.weeklyReport.findUniqueOrThrow({
        where: { id: reportId },
        select: supervisionReportDetailSelect,
      });
    });
  },

  review(
    reportId: string,
    reviewerId: string,
    reviewComments: string | undefined,
    ctx: SupervisionActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      const result = await tx.weeklyReport.updateMany({
        where: {
          id: reportId,
          status: WeeklyReportStatus.SUBMITTED,
        },
        data: {
          status: WeeklyReportStatus.REVIEWED,
          reviewedAt: new Date(),
          reviewedById: reviewerId,
          ...(reviewComments ? { reviewComments } : {}),
        },
      });

      if (result.count === 0) {
        throw new ConflictError(
          "Only a submitted report can be reviewed by the department head",
        );
      }

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.WEEKLY_REPORT_REVIEWED,
        entityType: AuditEntityType.WEEKLY_REPORT,
        entityId: reportId,
        metadata: { reviewerId, hasComments: Boolean(reviewComments) },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.weeklyReport.findUniqueOrThrow({
        where: { id: reportId },
        select: supervisionReportDetailSelect,
      });
    });
  },

  saveEvaluations(
    reportId: string,
    advisorId: string,
    reportMeta: {
      groupId: string;
      academicCycleId: string;
      reportingWeek: number;
    },
    evaluations: readonly EvaluationUpsertData[],
    ctx: SupervisionActorContext,
  ) {
    return prisma.$transaction(async (tx) => {
      for (const evaluation of evaluations) {
        await tx.studentEvaluation.upsert({
          where: {
            weeklyReportId_studentId: {
              weeklyReportId: reportId,
              studentId: evaluation.studentId,
            },
          },
          create: {
            weeklyReportId: reportId,
            studentId: evaluation.studentId,
            groupId: reportMeta.groupId,
            advisorId,
            academicCycleId: reportMeta.academicCycleId,
            reportingWeek: reportMeta.reportingWeek,
            completedWork: evaluation.completedWork,
            incompleteWork: evaluation.incompleteWork,
            accomplishments: evaluation.accomplishments,
            challenges: evaluation.challenges,
            rating: evaluation.rating,
            feedback: evaluation.feedback,
            comments: evaluation.comments,
          },
          update: {
            completedWork: evaluation.completedWork,
            incompleteWork: evaluation.incompleteWork,
            accomplishments: evaluation.accomplishments,
            challenges: evaluation.challenges,
            rating: evaluation.rating,
            feedback: evaluation.feedback,
            comments: evaluation.comments,
          },
        });
      }

      await writeSupervisionAudit(tx, {
        actorId: ctx.actorId,
        action: AuditAction.STUDENT_EVALUATION_SAVED,
        entityType: AuditEntityType.STUDENT_EVALUATION,
        entityId: reportId,
        metadata: {
          reportId,
          advisorId,
          studentIds: evaluations.map((evaluation) => evaluation.studentId),
        },
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      });

      return tx.studentEvaluation.findMany({
        where: { weeklyReportId: reportId },
        orderBy: { createdAt: "asc" },
        select: supervisionEvaluationSelect,
      });
    });
  },
};
