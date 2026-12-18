import { prisma } from "../../../lib/prisma.js";
import { notificationService } from "../../notification-management/index.js";
import {
  UserRole,
  WeeklyReportStatus,
  NotificationType,
  type Prisma,
} from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../../shared/index.js";
import { weeklyRatingScale, isRatingValid } from "../config/rating.config.js";
import {
  advisorFeedbackRepository,
  advisorQueryRepository,
  departmentQueryRepository,
  weeklyReportRepository,
  type EvaluationUpsertData,
} from "../repository/index.js";
import type {
  CreateAdvisorFeedbackInput,
  CreateWeeklyReportInput,
  DepartmentOverviewQuery,
  ListAdvisorFeedbackQuery,
  ListWeeklyReportsQuery,
  ReviewWeeklyReportInput,
  SaveEvaluationsInput,
  UpdateWeeklyReportInput,
} from "../schemas/index.js";
import type {
  AdvisorOverview,
  DepartmentOverview,
  GroupSupervisionDetail,
  SupervisionActorContext,
  WeeklyReportDetail,
  WeeklyReportListResult,
} from "../types/index.js";
import {
  assertGroupAccess,
  assertAssignedGroup,
  resolveAdvisorId,
} from "./supervision-access.helper.js";
import { assertReportComplete } from "./report-completeness.js";
import { reportLifecycle } from "./report-lifecycle.js";
import {
  mapEvaluation,
  mapFeedback,
  mapGroupSummary,
  mapReportDetail,
  mapReportSummary,
  mapTaskSummary,
} from "./supervision.mapper.js";

function assertPeriodRange(
  periodStart: Date | null,
  periodEnd: Date | null,
): void {
  if (periodStart && periodEnd && periodStart.getTime() > periodEnd.getTime()) {
    throw new BadRequestError("Report period start cannot be after period end");
  }
}

function assertOwner(reportAdvisorId: string, advisorId: string): void {
  if (reportAdvisorId !== advisorId) {
    throw new ForbiddenError(
      "Only the assigned advisor can modify this weekly report",
    );
  }
}

async function loadOwnedReport(
  reportId: string,
  advisorId: string,
): Promise<WeeklyReportDetail> {
  const record = await weeklyReportRepository.findById(reportId);
  if (!record) {
    throw new NotFoundError("Weekly report not found");
  }
  assertOwner(record.advisorId, advisorId);
  return mapReportDetail(record);
}

function assertDraft(report: WeeklyReportDetail): void {
  if (report.status !== WeeklyReportStatus.DRAFT) {
    reportLifecycle.assertEditable(report.status);
  }
}

function buildUpdateData(
  input: UpdateWeeklyReportInput,
): Prisma.WeeklyReportUpdateManyMutationInput {
  const data: Prisma.WeeklyReportUpdateManyMutationInput = {};
  if (input.reportingWeek !== undefined) {
    data.reportingWeek = input.reportingWeek;
  }
  if (input.periodStart !== undefined) {
    data.periodStart = input.periodStart ? new Date(input.periodStart) : null;
  }
  if (input.periodEnd !== undefined) {
    data.periodEnd = input.periodEnd ? new Date(input.periodEnd) : null;
  }
  if (input.accomplishments !== undefined) {
    data.accomplishments = input.accomplishments;
  }
  if (input.incompleteWork !== undefined) {
    data.incompleteWork = input.incompleteWork;
  }
  if (input.challenges !== undefined) data.challenges = input.challenges;
  if (input.recommendations !== undefined) {
    data.recommendations = input.recommendations;
  }
  if (input.overallAssessment !== undefined) {
    data.overallAssessment = input.overallAssessment;
  }
  if (input.overallProgress !== undefined) {
    data.overallProgress = input.overallProgress;
  }
  return data;
}

export const supervisionService = {
  getConfig() {
    return { ratingScale: weeklyRatingScale };
  },

  async getAdvisorOverview(
    ctx: SupervisionActorContext,
  ): Promise<AdvisorOverview> {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Advisor access is required");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const groups = await advisorQueryRepository.findAssignedGroups(advisorId);
    const memberUserIds = groups.flatMap((group) =>
      group.members.map((member) => member.student.userId),
    );
    const proposals = await advisorQueryRepository.findProposalsForGroups(
      groups.map((group) => group.id),
      memberUserIds,
    );
    const reportCounts =
      await weeklyReportRepository.countByStatusForAdvisor(advisorId);

    const summaries = groups.map((group) =>
      mapGroupSummary(
        group,
        proposals.find((proposal) => proposal.groupId === group.id) ??
          proposals.find((proposal) =>
            group.members.some(
              (member) => member.student.userId === proposal.studentId,
            ),
          ),
      ),
    );

    return {
      stats: {
        assignedGroups: summaries.length,
        totalStudents: summaries.reduce(
          (sum, group) => sum + group.members.length,
          0,
        ),
        activeGroups: summaries.filter((group) => group.isActive).length,
        draftReports: reportCounts.draft,
        submittedReports: reportCounts.submitted,
        overdueTasks: summaries.reduce(
          (sum, group) => sum + group.taskProgress.overdue,
          0,
        ),
        groupsRequiringAttention: summaries.filter(
          (group) => group.requiresAttention,
        ).length,
      },
      groups: summaries,
    };
  },

  async getDepartmentOverview(
    query: DepartmentOverviewQuery,
    ctx: SupervisionActorContext,
  ): Promise<DepartmentOverview> {
    if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError("Department head access is required");
    }

    const latestWeek = query.reportingWeek
      ? null
      : await departmentQueryRepository.findLatestReportingWeek(query.cycleId);
    const reportingWeek = query.reportingWeek ?? latestWeek?.reportingWeek ?? null;

    const scopedQuery: DepartmentOverviewQuery = {
      ...(query.cycleId ? { cycleId: query.cycleId } : {}),
      ...(reportingWeek ? { reportingWeek } : {}),
    };

    const [counts, activeGroups, reportedGroups, concerningGroups, recent, filterOptions] =
      await Promise.all([
        departmentQueryRepository.countByStatus(scopedQuery),
        departmentQueryRepository.findActiveGroupIds(query.cycleId),
        reportingWeek
          ? departmentQueryRepository.findGroupIdsWithReports(
              reportingWeek,
              query.cycleId,
            )
          : Promise.resolve([]),
        departmentQueryRepository.countConcerningGroups(scopedQuery),
        departmentQueryRepository.findRecentSubmissions(scopedQuery),
        departmentQueryRepository.findFilterOptions(),
      ]);

    return {
      stats: {
        totalReports: counts.total,
        awaitingReview: counts.submitted,
        reviewedReports: counts.reviewed,
        draftReports: counts.draft,
        missingReports: Math.max(0, activeGroups.length - reportedGroups.length),
        concerningGroups,
        reportingWeek,
      },
      recentSubmissions: recent.map(mapReportSummary),
      filterOptions,
    };
  },

  async getGroupDetail(
    groupId: string,
    ctx: SupervisionActorContext,
  ): Promise<GroupSupervisionDetail> {
    const { group } = await assertGroupAccess(groupId, ctx);

    const proposals = await advisorQueryRepository.findProposalsForGroups(
      [groupId],
      group.members.map((member) => member.student.userId),
    );
    const summary = mapGroupSummary(
      group,
      proposals.find((proposal) => proposal.groupId === groupId) ??
        proposals.find((proposal) =>
          group.members.some(
            (member) => member.student.userId === proposal.studentId,
          ),
        ),
    );

    const [tasks, reports, evaluations, feedback] = await Promise.all([
      advisorQueryRepository.findTasksForGroup(groupId),
      weeklyReportRepository.findByGroup(groupId),
      advisorQueryRepository.findEvaluationsForGroup(groupId),
      advisorQueryRepository.findFeedbackForGroup(groupId),
    ]);

    return {
      group: summary,
      tasks: tasks.map((task) => mapTaskSummary(task)),
      reports: reports.map(mapReportSummary),
      evaluations: evaluations.map(mapEvaluation),
      feedback: feedback.map(mapFeedback),
    };
  },

  async listReports(
    query: ListWeeklyReportsQuery,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportListResult> {
    let advisorId: string | undefined;

    if (ctx.actorRole === UserRole.ADVISOR) {
      advisorId = await resolveAdvisorId(ctx.actorId);
      if (query.groupId) {
        await assertAssignedGroup(advisorId, query.groupId);
      }
    } else if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError("You cannot access supervision reports");
    }

    const { items, total } = await weeklyReportRepository.list(
      query,
      advisorId,
    );

    return {
      items: items.map(mapReportSummary),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getReportById(
    reportId: string,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    const record = await weeklyReportRepository.findById(reportId);
    if (!record) {
      throw new NotFoundError("Weekly report not found");
    }

    if (ctx.actorRole === UserRole.ADVISOR) {
      const advisorId = await resolveAdvisorId(ctx.actorId);
      assertOwner(record.advisorId, advisorId);
    } else if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError("You cannot access supervision reports");
    }

    return mapReportDetail(record);
  },

  async createReport(
    input: CreateWeeklyReportInput,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Only advisors can create weekly reports");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const group = await assertAssignedGroup(advisorId, input.groupId);
    if (!group.isActive) {
      throw new BadRequestError(
        "Cannot create a weekly report for an inactive project group",
      );
    }

    assertPeriodRange(
      input.periodStart ? new Date(input.periodStart) : null,
      input.periodEnd ? new Date(input.periodEnd) : null,
    );

    const existing = await weeklyReportRepository.findExistingForWeek(
      input.groupId,
      input.reportingWeek,
    );
    if (existing) {
      throw new ConflictError(
        `A weekly report for week ${input.reportingWeek} already exists for this group`,
      );
    }

    const created = await weeklyReportRepository.createDraft(
      advisorId,
      group.academicCycle.id,
      input,
      ctx,
    );
    return mapReportDetail(created);
  },

  async updateReport(
    reportId: string,
    input: UpdateWeeklyReportInput,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Only advisors can update weekly reports");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const report = await loadOwnedReport(reportId, advisorId);
    assertDraft(report);

    const periodStart =
      input.periodStart !== undefined
        ? input.periodStart
          ? new Date(input.periodStart)
          : null
        : report.periodStart;
    const periodEnd =
      input.periodEnd !== undefined
        ? input.periodEnd
          ? new Date(input.periodEnd)
          : null
        : report.periodEnd;
    assertPeriodRange(periodStart, periodEnd);

    if (
      input.reportingWeek !== undefined &&
      input.reportingWeek !== report.reportingWeek
    ) {
      const duplicate = await weeklyReportRepository.findExistingForWeek(
        report.groupId,
        input.reportingWeek,
        reportId,
      );
      if (duplicate) {
        throw new ConflictError(
          `A weekly report for week ${input.reportingWeek} already exists for this group`,
        );
      }
    }

    const updated = await weeklyReportRepository.updateDraft(
      reportId,
      advisorId,
      buildUpdateData(input),
      ctx,
    );
    return mapReportDetail(updated);
  },

  async submitReport(
    reportId: string,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Only advisors can submit weekly reports");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const record = await weeklyReportRepository.findById(reportId);
    if (!record) {
      throw new NotFoundError("Weekly report not found");
    }
    assertOwner(record.advisorId, advisorId);

    reportLifecycle.assertTransition(record.status, WeeklyReportStatus.SUBMITTED);

    assertReportComplete({
      report: record,
      activeStudentIds: record.group.members.map((member) => member.student.id),
      evaluations: record.evaluations.map((evaluation) => ({
        studentId: evaluation.studentId,
        feedback: evaluation.feedback,
        rating: evaluation.rating,
      })),
    });

    const submitted = await weeklyReportRepository.submit(
      reportId,
      advisorId,
      ctx,
    );
    try {
      const departmentHeads = await prisma.user.findMany({
        where: {
          role: UserRole.DEPARTMENT_HEAD,
          isActive: true,
        },
        select: { id: true },
      });

      await Promise.allSettled(
        departmentHeads.map((head) =>
          notificationService.createNotification({
            recipientId: head.id,
            title: "Weekly report submitted",
            message: "An advisor has submitted a weekly report for review.",
            type: NotificationType.WEEKLY_REPORT_SUBMITTED,
          }),
        ),
      );
    } catch (error) {
      console.error("Weekly report notification failed:", error);
    }

    return mapReportDetail(submitted);
  },

  async reviewReport(
    reportId: string,
    input: ReviewWeeklyReportInput,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError("Only the department head can review reports");
    }

    const existing = await weeklyReportRepository.findById(reportId);
    if (!existing) {
      throw new NotFoundError("Weekly report not found");
    }
    reportLifecycle.assertTransition(
      existing.status,
      WeeklyReportStatus.REVIEWED,
    );

    const reviewed = await weeklyReportRepository.review(
      reportId,
      ctx.actorId,
      input.reviewComments,
      ctx,
    );
    return mapReportDetail(reviewed);
  },

  async saveEvaluations(
    reportId: string,
    input: SaveEvaluationsInput,
    ctx: SupervisionActorContext,
  ): Promise<WeeklyReportDetail> {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Only advisors can evaluate students");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const record = await weeklyReportRepository.findById(reportId);
    if (!record) {
      throw new NotFoundError("Weekly report not found");
    }
    assertOwner(record.advisorId, advisorId);
    if (record.status !== WeeklyReportStatus.DRAFT) {
      reportLifecycle.assertEditable(record.status);
    }

    const activeStudents = new Map(
      record.group.members.map((member) => [
        member.student.id,
        member.student.id,
      ]),
    );
    const seenStudents = new Set<string>();
    const evaluations: EvaluationUpsertData[] = [];

    for (const item of input.evaluations) {
      if (!activeStudents.has(item.studentId)) {
        throw new BadRequestError(
          "Evaluations can only be recorded for active group members",
        );
      }
      if (seenStudents.has(item.studentId)) {
        throw new BadRequestError(
          "Each student can only have one evaluation per weekly report",
        );
      }
      seenStudents.add(item.studentId);

      const rating = item.rating ?? null;
      if (!isRatingValid(rating)) {
        throw new BadRequestError(
          weeklyRatingScale.enabled
            ? `Rating must be between ${weeklyRatingScale.min} and ${weeklyRatingScale.max}`
            : "Weekly rating scale is not configured",
        );
      }

      evaluations.push({
        studentId: item.studentId,
        completedWork: item.completedWork ?? null,
        incompleteWork: item.incompleteWork ?? null,
        accomplishments: item.accomplishments ?? null,
        challenges: item.challenges ?? null,
        rating,
        feedback: item.feedback,
        comments: item.comments ?? null,
      });
    }

    await weeklyReportRepository.saveEvaluations(
      reportId,
      advisorId,
      {
        groupId: record.groupId,
        academicCycleId: record.academicCycleId,
        reportingWeek: record.reportingWeek,
      },
      evaluations,
      ctx,
    );

    const updated = await weeklyReportRepository.findById(reportId);
    if (!updated) {
      throw new NotFoundError("Weekly report not found");
    }
    return mapReportDetail(updated);
  },

  async listFeedback(
    query: ListAdvisorFeedbackQuery,
    ctx: SupervisionActorContext,
  ) {
    let advisorId: string | undefined;

    if (ctx.actorRole === UserRole.ADVISOR) {
      advisorId = await resolveAdvisorId(ctx.actorId);
      if (query.groupId) {
        await assertAssignedGroup(advisorId, query.groupId);
      }
    } else if (ctx.actorRole !== UserRole.DEPARTMENT_HEAD) {
      throw new ForbiddenError("You cannot access advisor feedback");
    }

    const feedback = await advisorQueryRepository.listFeedback(
      query,
      advisorId,
    );
    return feedback.map(mapFeedback);
  },

  async createFeedback(
    input: CreateAdvisorFeedbackInput,
    ctx: SupervisionActorContext,
  ) {
    if (ctx.actorRole !== UserRole.ADVISOR) {
      throw new ForbiddenError("Only advisors can record supervision feedback");
    }

    const advisorId = await resolveAdvisorId(ctx.actorId);
    const group = await assertAssignedGroup(advisorId, input.groupId);
    if (!group.isActive) {
      throw new BadRequestError(
        "Cannot record feedback for an inactive project group",
      );
    }

    if (input.studentId) {
      const isMember = group.members.some(
        (member) => member.student.id === input.studentId,
      );
      if (!isMember) {
        throw new BadRequestError(
          "Feedback can only be linked to an active group member",
        );
      }
    }

    if (input.weeklyReportId) {
      const report = await weeklyReportRepository.findById(
        input.weeklyReportId,
      );
      if (!report) {
        throw new NotFoundError("Weekly report not found");
      }
      if (report.groupId !== input.groupId || report.advisorId !== advisorId) {
        throw new BadRequestError(
          "Feedback report must belong to the same group and advisor",
        );
      }
    }

    const created = await advisorFeedbackRepository.create(
      {
        groupId: input.groupId,
        advisorId,
        studentId: input.studentId ?? null,
        weeklyReportId: input.weeklyReportId ?? null,
        content: input.content,
        type: input.type,
      },
      ctx,
    );

    return mapFeedback(created);
  },
};





