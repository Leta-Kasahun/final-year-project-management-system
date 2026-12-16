import {
  ApprovalDecision,
  ProgressReportStatus,
  ProjectGroupStatus,
  ProjectSubmissionStatus,
  ProjectSubmissionType,
  UserRole,
} from "../../../generated/prisma/client.js";
import { InternalServerError, NotFoundError } from "../../../shared/index.js";
import { reportingRepository } from "../repository/reporting.repository.js";
import type {
  PaginatedAcademicYearQuery,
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

async function ensureAcademicYear(query: ReportingFilter) {
  if (!query.academicYearId) return;
  const academicYear = await reportingRepository.findAcademicYear(
    query.academicYearId,
  );
  if (!academicYear) throw new NotFoundError("Academic year not found");
}

function sumCounts(rows: { _count: { _all: number } }[]) {
  return rows.reduce((total, row) => total + row._count._all, 0);
}

export const reportingService = {
  listAcademicYears() {
    return reportingRepository.listAcademicYears();
  },

  async getDepartmentOverview(query: ReportingFilter) {
    await ensureAcademicYear(query);
    const result = await reportingRepository.getDepartmentOverview(query);
    const submissionsByStatus: Record<ProjectSubmissionStatus, number> = {
      [ProjectSubmissionStatus.SUBMITTED]: 0,
      [ProjectSubmissionStatus.UNDER_REVIEW]: 0,
      [ProjectSubmissionStatus.APPROVED]: 0,
      [ProjectSubmissionStatus.REVISION_REQUIRED]: 0,
      [ProjectSubmissionStatus.REJECTED]: 0,
    };
    const progressReportsByStatus: Record<ProgressReportStatus, number> = {
      [ProgressReportStatus.SUBMITTED]: 0,
      [ProgressReportStatus.REVIEWED]: 0,
      [ProgressReportStatus.NEEDS_REVISION]: 0,
    };

    for (const row of result.submissionStatuses) {
      submissionsByStatus[row.status] = row._count._all;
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
        submissions: sumCounts(result.submissionStatuses),
        progressReports: sumCounts(result.progressStatuses),
      },
      submissionsByStatus,
      progressReportsByStatus,
    };
  },

  async getGroupProgress(query: PaginatedReportingQuery, actor: ReportingActor) {
    await ensureAcademicYear(query);
    const result = await reportingRepository.listGroupProgress(
      query,
      actor.role === UserRole.ADVISOR ? actor.id : undefined,
    );
    return {
      data: result.items.map((group) => {
        const latestReport = group.progressReports[0];
        return {
          id: group.id,
          name: group.name,
          projectTitle: group.projectTitle,
          status: group.status,
          advisor: group.advisor,
          memberCount: group._count.members,
          latestReport: latestReport
            ? {
                ...latestReport,
                progressPercentage: Number(latestReport.progressPercentage),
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
    await ensureAcademicYear(query);
    const result = await reportingRepository.listStudentPerformance(
      query,
      actor.id,
      actor.role,
    );
    return {
      data: result.items.map((student) => {
        const assessments = student.studentAssessments.map((assessment) => {
          const score = Number(assessment.score);
          const maximumScore = Number(assessment.maximumScore);
          if (maximumScore <= 0) {
            throw new InternalServerError(
              "Assessment maximum score must be greater than zero",
            );
          }
          return {
            ...assessment,
            score,
            maximumScore,
            scorePercentage: (score / maximumScore) * 100,
          };
        });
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
          groups: student.groupMemberships.map(({ group }) => group),
          assessments,
          averageScorePercentage,
        };
      }),
      pagination: pagination(query.page, query.limit, result.total),
    };
  },

  async getAdvisorWorkload(
    query: PaginatedAcademicYearQuery,
    actor: ReportingActor,
  ) {
    await ensureAcademicYear(query);
    const result = await reportingRepository.listAdvisorWorkload(
      query,
      actor.role === UserRole.ADVISOR ? actor.id : undefined,
    );
    return {
      data: result.items.map((advisor) => {
        const activeGroups = advisor.advisedGroups.filter(
          (group) => group.status === ProjectGroupStatus.ACTIVE,
        );
        return {
          advisor: {
            id: advisor.id,
            firstName: advisor.firstName,
            lastName: advisor.lastName,
          },
          groupCount: advisor.advisedGroups.length,
          activeGroupCount: activeGroups.length,
          studentCount: advisor.advisedGroups.reduce(
            (total, group) => total + group._count.members,
            0,
          ),
          groups: advisor.advisedGroups.map((group) => ({
            id: group.id,
            name: group.name,
            status: group.status,
            studentCount: group._count.members,
          })),
        };
      }),
      pagination: pagination(query.page, query.limit, result.total),
    };
  },

  async getSubmissionApprovalStats(query: ReportingFilter) {
    await ensureAcademicYear(query);
    const result =
      await reportingRepository.getSubmissionApprovalStats(query);
    const submissionsByTypeAndStatus = Object.values(
      ProjectSubmissionType,
    ).flatMap((type) =>
      Object.values(ProjectSubmissionStatus).map((status) => {
        const row = result.submissions.find(
          (item) => item.type === type && item.status === status,
        );
        return { type, status, count: row?._count._all ?? 0 };
      }),
    );
    const approvalsByDecision: Record<ApprovalDecision, number> = {
      [ApprovalDecision.APPROVED]: 0,
      [ApprovalDecision.REVISION_REQUIRED]: 0,
      [ApprovalDecision.REJECTED]: 0,
    };
    for (const row of result.reviews) {
      approvalsByDecision[row.decision] = row._count._all;
    }

    return {
      totals: {
        submissions: sumCounts(result.submissions),
        reviews: sumCounts(result.reviews),
      },
      submissionsByTypeAndStatus,
      approvalsByDecision,
    };
  },
};
