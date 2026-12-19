import {
  DocumentStatus,
  ProposalDecision,
  ProposalStatus,
  TitleRoundStatus,
  WeeklyReportStatus,
  UserRole,
} from "../../../generated/prisma/client.js";
import { InternalServerError, NotFoundError } from "../../../shared/index.js";
import { reportingRepository } from "../repository/reporting.repository.js";
import type {
  PaginatedAcademicCycleQuery,
  PaginatedReportingQuery,
  ReportingActor,
  ReportingFilter,
  StudentPerformanceQuery,
} from "../types/reporting.types.js";

function pagination(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function ensureAcademicCycle(query: ReportingFilter) {
  if (!query.academicCycleId) return;
  const academicCycle = await reportingRepository.findAcademicCycle(
    query.academicCycleId,
  );
  if (!academicCycle) throw new NotFoundError("Academic cycle not found");
}

function sumCounts(rows: { _count: { _all: number } }[]) {
  return rows.reduce((total, row) => total + row._count._all, 0);
}

type SubmissionStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REVISION_REQUIRED"
  | "REJECTED";
type ApprovalDecision = "APPROVED" | "REVISION_REQUIRED" | "REJECTED";

function proposalSubmissionStatus(status: ProposalStatus): SubmissionStatus {
  switch (status) {
    case ProposalStatus.DRAFT:
      return "DRAFT";
    case ProposalStatus.PENDING_REVIEW:
      return "UNDER_REVIEW";
    case ProposalStatus.REVISION_REQUESTED:
      return "REVISION_REQUIRED";
    case ProposalStatus.APPROVED:
      return "APPROVED";
    case ProposalStatus.REJECTED:
      return "REJECTED";
  }
}

function documentSubmissionStatus(status: DocumentStatus): SubmissionStatus {
  switch (status) {
    case DocumentStatus.DRAFT:
      return "DRAFT";
    case DocumentStatus.SUBMITTED:
      return "SUBMITTED";
    case DocumentStatus.UNDER_REVIEW:
      return "UNDER_REVIEW";
    case DocumentStatus.APPROVED:
      return "APPROVED";
    case DocumentStatus.REVISION_REQUESTED:
      return "REVISION_REQUIRED";
  }
}

function titleSubmissionStatus(status: TitleRoundStatus): SubmissionStatus {
  switch (status) {
    case TitleRoundStatus.DRAFT:
      return "DRAFT";
    case TitleRoundStatus.SUBMITTED:
      return "SUBMITTED";
    case TitleRoundStatus.UNDER_REVIEW:
      return "UNDER_REVIEW";
    case TitleRoundStatus.APPROVED_TITLE_SELECTED:
      return "APPROVED";
    case TitleRoundStatus.ALL_REJECTED:
      return "REJECTED";
  }
}

function documentApprovalDecision(status: DocumentStatus) {
  if (status === DocumentStatus.APPROVED) return "APPROVED";
  if (status === DocumentStatus.REVISION_REQUESTED) {
    return "REVISION_REQUIRED";
  }
  return null;
}

function titleApprovalDecision(status: TitleRoundStatus) {
  if (status === TitleRoundStatus.APPROVED_TITLE_SELECTED) {
    return "APPROVED";
  }
  if (status === TitleRoundStatus.ALL_REJECTED) {
    return "REJECTED";
  }
  return null;
}

function proposalApprovalDecision(
  decision: ProposalDecision,
): ApprovalDecision {
  switch (decision) {
    case ProposalDecision.APPROVE:
      return "APPROVED";
    case ProposalDecision.REQUEST_REVISION:
      return "REVISION_REQUIRED";
    case ProposalDecision.REJECT:
      return "REJECTED";
  }
}

export const reportingService = {
  listAcademicCycles() {
    return reportingRepository.listAcademicCycles();
  },

  async getDepartmentOverview(query: ReportingFilter) {
    await ensureAcademicCycle(query);
    const [result, submissionStats] = await Promise.all([
      reportingRepository.getDepartmentOverview(query),
      reportingRepository.getSubmissionApprovalStats(query),
    ]);
    const submissionsByStatus: Record<SubmissionStatus, number> = {
      DRAFT: 0,
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      APPROVED: 0,
      REVISION_REQUIRED: 0,
      REJECTED: 0,
    };
    const progressReportsByStatus: Record<WeeklyReportStatus, number> = {
      [WeeklyReportStatus.DRAFT]: 0,
      [WeeklyReportStatus.SUBMITTED]: 0,
      [WeeklyReportStatus.REVIEWED]: 0,
    };

    for (const row of submissionStats.proposals) {
      const status = proposalSubmissionStatus(row.status);
      submissionsByStatus[status] += row._count._all;
    }
    for (const row of submissionStats.documents) {
      const status = documentSubmissionStatus(row.status);
      submissionsByStatus[status] += row._count._all;
    }
    for (const row of submissionStats.titleRounds) {
      const status = titleSubmissionStatus(row.status);
      submissionsByStatus[status] += row._count._all;
    }
    for (const row of result.progressStatuses) {
      progressReportsByStatus[row.status] = row._count._all;
    }

    return {
      totals: {
        groups: result.groupCount,
        activeGroups: result.activeGroupCount,
        students: result.studentCount,
        advisors: result.advisorCount,
        submissions:
          sumCounts(submissionStats.proposals) +
          sumCounts(submissionStats.documents) +
          sumCounts(submissionStats.titleRounds),
        progressReports: sumCounts(result.progressStatuses),
      },
      submissionsByStatus,
      progressReportsByStatus,
    };
  },

  async getGroupProgress(query: PaginatedReportingQuery, actor: ReportingActor) {
    await ensureAcademicCycle(query);
    const result = await reportingRepository.listGroupProgress(
      query,
      actor.role === UserRole.ADVISOR ? actor.id : undefined,
    );
    return {
      data: result.items.map((group) => {
        const latestReport = group.weeklyReports[0];
        return {
          id: group.id,
          name: group.name,
          projectTitle:
            group.titleRounds[0]?.decision?.selectedTitle?.title ?? null,
          status: group.isActive ? "ACTIVE" : "INACTIVE",
          advisor: group.advisorAssignments[0]?.advisor.user ?? null,
          memberCount: group.members.length,
          latestReport: latestReport
            ? {
                reportingWeek: latestReport.reportingWeek,
                overallProgress: latestReport.overallProgress,
                summary:
                  latestReport.overallAssessment ??
                  latestReport.accomplishments,
                status: latestReport.status,
                submittedAt: latestReport.submittedAt,
              }
            : null,
        };
      }),
      pagination: pagination(query.page, query.limit, result.total),
    };
  },

  async getStudentPerformance(
    query: StudentPerformanceQuery,
    actor: ReportingActor,
  ) {
    await ensureAcademicCycle(query);
    const result = await reportingRepository.listStudentPerformance(
      query,
      actor.id,
      actor.role,
    );
    return {
      data: result.items.map((student) => {
        const assessments =
          student.studentProfile?.defenseGrades.map((grade) => {
            if (!grade.submittedAt || grade.components.length === 0) {
              throw new InternalServerError(
                "Submitted defense grade is missing required assessment data",
              );
            }
            if (grade.components.some((component) => component.score === null)) {
              throw new InternalServerError(
                "Submitted defense grade contains an unscored component",
              );
            }
            const scoredComponents = grade.components;
            const score = scoredComponents.reduce(
              (total, component) => total + Number(component.score),
              0,
            );
            const maximumScore = scoredComponents.reduce(
              (total, component) => total + Number(component.maxScore),
              0,
            );
            if (maximumScore <= 0) {
              throw new InternalServerError(
                "Assessment maximum score must be greater than zero",
              );
            }
            return {
              id: grade.id,
              type: "FINAL_DEFENSE" as const,
              score,
              maximumScore,
              scorePercentage: (score / maximumScore) * 100,
              assessedAt: grade.submittedAt,
              group: grade.group,
            };
          }) ?? [];
        const averageScorePercentage =
          assessments.length > 0
            ? assessments.reduce(
                (total, assessment) =>
                  total + assessment.scorePercentage,
                0,
              ) / assessments.length
            : null;

        return {
          student: {
            id: student.id,
            firstName: student.firstName,
            lastName: student.lastName,
            studentId: student.studentId,
          },
          groups:
            student.studentProfile?.memberships.map(({ group }) => group) ?? [],
          assessments,
          averageScorePercentage,
        };
      }),
      pagination: pagination(query.page, query.limit, result.total),
    };
  },

  async getAdvisorWorkload(
    query: PaginatedAcademicCycleQuery,
    actor: ReportingActor,
  ) {
    await ensureAcademicCycle(query);
    const result = await reportingRepository.listAdvisorWorkload(
      query,
      actor.role === UserRole.ADVISOR ? actor.id : undefined,
    );
    return {
      data: result.items.map((advisor) => {
        const groups =
          advisor.advisorProfile?.assignments.map(({ group }) => ({
            ...group,
            studentCount: group.members.length,
            status: group.isActive ? "ACTIVE" : "INACTIVE",
          })) ?? [];
        const activeGroupCount = groups.filter(
          (group) => group.isActive,
        ).length;
        return {
          advisor: {
            id: advisor.id,
            firstName: advisor.firstName,
            lastName: advisor.lastName,
          },
          groupCount: groups.length,
          activeGroupCount,
          studentCount: groups.reduce(
            (total, group) => total + group.studentCount,
            0,
          ),
          groups: groups.map((group) => ({
            id: group.id,
            name: group.name,
            status: group.status,
            studentCount: group.studentCount,
          })),
        };
      }),
      pagination: pagination(query.page, query.limit, result.total),
    };
  },

  async getSubmissionApprovalStats(query: ReportingFilter) {
    await ensureAcademicCycle(query);
    const result =
      await reportingRepository.getSubmissionApprovalStats(query);
    const submissionsByTypeAndStatus = [
      ...result.proposals.map((row) => ({
        type: "PROPOSAL" as const,
        status: proposalSubmissionStatus(row.status),
        count: row._count._all,
      })),
      ...result.documents.map((row) => ({
        type: "SRS" as const,
        status: documentSubmissionStatus(row.status),
        count: row._count._all,
      })),
      ...result.titleRounds.map((row) => ({
        type: "TITLE" as const,
        status: titleSubmissionStatus(row.status),
        count: row._count._all,
      })),
    ];
    const approvalsByDecision: Record<ApprovalDecision, number> = {
      APPROVED: 0,
      REVISION_REQUIRED: 0,
      REJECTED: 0,
    };
    const documentDecisionCount = result.documents
      .filter((row) => documentApprovalDecision(row.status) !== null)
      .reduce((total, row) => total + row._count._all, 0);
    const titleDecisionCount = result.titleRounds
      .filter((row) => titleApprovalDecision(row.status) !== null)
      .reduce((total, row) => total + row._count._all, 0);
    for (const row of result.proposalReviews) {
      const decision = proposalApprovalDecision(row.decision);
      approvalsByDecision[decision] += row._count._all;
    }
    for (const row of result.documents) {
      const decision = documentApprovalDecision(row.status);
      if (decision) approvalsByDecision[decision] += row._count._all;
    }
    for (const row of result.titleRounds) {
      const decision = titleApprovalDecision(row.status);
      if (decision) approvalsByDecision[decision] += row._count._all;
    }

    return {
      totals: {
        submissions:
          sumCounts(result.proposals) +
          sumCounts(result.documents) +
          sumCounts(result.titleRounds),
        reviews:
          sumCounts(result.proposalReviews) +
          documentDecisionCount +
          titleDecisionCount,
      },
      submissionsByTypeAndStatus,
      approvalsByDecision,
    };
  },
};
