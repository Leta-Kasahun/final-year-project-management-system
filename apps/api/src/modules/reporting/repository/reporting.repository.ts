import { UserRole, type Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import type {
  PaginatedAcademicCycleQuery,
  PaginatedReportingQuery,
  ReportingFilter,
  StudentPerformanceQuery,
} from "../types/reporting.types.js";

function endExclusive(to?: Date): Date | undefined {
  if (!to) return undefined;
  const end = new Date(to);
  end.setUTCDate(end.getUTCDate() + 1);
  return end;
}

function dateRange(
  from?: Date,
  to?: Date,
): Prisma.DateTimeFilter | undefined {
  const until = endExclusive(to);
  if (!from && !until) return undefined;
  return {
    ...(from ? { gte: from } : {}),
    ...(until ? { lt: until } : {}),
  };
}

function groupWhere(
  query: ReportingFilter,
  advisorId?: string,
): Prisma.ProjectGroupWhereInput {
  return {
    ...(query.academicCycleId
      ? { academicCycleId: query.academicCycleId }
      : {}),
    ...(advisorId
      ? {
          advisorAssignments: {
            some: { advisor: { userId: advisorId }, endedAt: null },
          },
        }
      : {}),
  };
}

export const reportingRepository = {
  listAcademicCycles() {
    return prisma.academicCycle.findMany({
      orderBy: { startDate: "desc" },
      select: { id: true, name: true, startDate: true, endDate: true },
    });
  },

  findAcademicCycle(id: string) {
    return prisma.academicCycle.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  },

  async getDepartmentOverview(query: ReportingFilter) {
    const groups = groupWhere(query);
    const submissionDates = dateRange(query.from, query.to);
    const [
      groupCount,
      activeGroupCount,
      studentCount,
      advisorCount,
      progressStatuses,
    ] = await Promise.all([
      prisma.projectGroup.count({ where: groups }),
      prisma.projectGroup.count({ where: { ...groups, isActive: true } }),
      prisma.student.count({
        where: { memberships: { some: { group: groups, leftAt: null } } },
      }),
      prisma.advisor.count({
        where: {
          assignments: { some: { group: groups, endedAt: null } },
        },
      }),
      prisma.weeklyReport.groupBy({
        by: ["status"],
        where: {
          group: groups,
          ...(submissionDates ? { submittedAt: submissionDates } : {}),
        },
        _count: { _all: true },
      }),
    ]);

    return {
      groupCount,
      activeGroupCount,
      studentCount,
      advisorCount,
      progressStatuses,
    };
  },

  async listGroupProgress(query: PaginatedReportingQuery, advisorId?: string) {
    const groups = groupWhere(query, advisorId);
    const reportDates = dateRange(query.from, query.to);
    const where: Prisma.ProjectGroupWhereInput = groups;
    const skip = (query.page - 1) * query.limit;
    const [items, total] = await Promise.all([
      prisma.projectGroup.findMany({
        where,
        orderBy: { name: "asc" },
        skip,
        take: query.limit,
        select: {
          id: true,
          name: true,
          isActive: true,
          members: {
            where: { leftAt: null },
            select: { id: true },
          },
          advisorAssignments: {
            where: { endedAt: null },
            orderBy: { assignedAt: "desc" },
            take: 1,
            select: {
              advisor: {
                select: {
                  user: {
                    select: { id: true, firstName: true, lastName: true },
                  },
                },
              },
            },
          },
          titleRounds: {
            where: { status: "APPROVED_TITLE_SELECTED" },
            orderBy: { roundNumber: "desc" },
            take: 1,
            select: {
              decision: {
                select: {
                  selectedTitle: { select: { title: true } },
                },
              },
            },
          },
          weeklyReports: {
            where: {
              status: { in: ["SUBMITTED", "REVIEWED"] },
              ...(reportDates ? { submittedAt: reportDates } : {}),
            },
            orderBy: [{ reportingWeek: "desc" }, { submittedAt: "desc" }],
            take: 1,
            select: {
              reportingWeek: true,
              overallProgress: true,
              overallAssessment: true,
              accomplishments: true,
              status: true,
              submittedAt: true,
            },
          },
        },
      }),
      prisma.projectGroup.count({ where }),
    ]);
    return { items, total };
  },

  async listStudentPerformance(
    query: StudentPerformanceQuery,
    actorId: string,
    actorRole: UserRole,
  ) {
    const advisorId = actorRole === UserRole.ADVISOR ? actorId : undefined;
    const groups = groupWhere(query, advisorId);
    const assessmentDates = dateRange(query.from, query.to);
    const isStudent = actorRole === UserRole.STUDENT;
    const where: Prisma.UserWhereInput = {
      role: UserRole.STUDENT,
      ...(isStudent
        ? { id: actorId }
        : {
            ...(query.studentId ? { id: query.studentId } : {}),
            studentProfile: {
              is: {
                memberships: { some: { group: groups } },
              },
            },
          }),
    };
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        skip,
        take: query.limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          studentId: true,
          studentProfile: {
            select: {
              memberships: {
                where: { group: groups },
                select: {
                  group: {
                    select: {
                      id: true,
                      name: true,
                      academicCycle: { select: { id: true, name: true } },
                    },
                  },
                },
              },
              weeklyEvaluations: {
                where: {
                  group: groups,
                  ...(assessmentDates ? { createdAt: assessmentDates } : {}),
                },
                orderBy: { createdAt: "desc" },
                select: {
                  id: true,
                  rating: true,
                  createdAt: true,
                  reportingWeek: true,
                  group: { select: { id: true, name: true } },
                },
              },
              defenseGrades: {
                where: {
                  group: groups,
                  status: "SUBMITTED",
                  ...(assessmentDates ? { submittedAt: assessmentDates } : {}),
                },
                orderBy: { submittedAt: "desc" },
                select: {
                  id: true,
                  submittedAt: true,
                  group: { select: { id: true, name: true } },
                  components: {
                    select: { score: true, maxScore: true },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  },

  async listAdvisorWorkload(
    query: PaginatedAcademicCycleQuery,
    advisorId?: string,
  ) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.UserWhereInput = advisorId
      ? { id: advisorId, role: UserRole.ADVISOR }
      : { role: UserRole.ADVISOR };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        skip,
        take: query.limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          advisorProfile: {
            select: {
              assignments: {
                where: { group: groupWhere(query), endedAt: null },
                orderBy: { assignedAt: "desc" },
                select: {
                  group: {
                    select: {
                      id: true,
                      name: true,
                      isActive: true,
                      members: {
                        where: { leftAt: null },
                        select: { id: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  },

  async getSubmissionApprovalStats(query: ReportingFilter) {
    const submittedDates = dateRange(query.from, query.to);
    const reviewedDates = dateRange(query.from, query.to);
    const groups = groupWhere(query);
    const studentGroups = {
      student: {
        studentProfile: {
          is: {
            memberships: { some: { group: groups } },
          },
        },
      },
    } satisfies Prisma.ProposalWhereInput;
    const [proposals, proposalReviews, documents, titleRounds] =
      await Promise.all([
        prisma.proposal.groupBy({
          by: ["status"],
          where: {
            ...studentGroups,
            ...(submittedDates ? { submittedAt: submittedDates } : {}),
          },
          _count: { _all: true },
        }),
        prisma.proposalReview.groupBy({
          by: ["decision"],
          where: {
            proposal: studentGroups,
            ...(reviewedDates ? { reviewedAt: reviewedDates } : {}),
          },
          _count: { _all: true },
        }),
        prisma.projectDocument.groupBy({
          by: ["status"],
          where: {
            group: groups,
            ...(submittedDates ? { submittedAt: submittedDates } : {}),
          },
          _count: { _all: true },
        }),
        prisma.titleSubmissionRound.groupBy({
          by: ["status"],
          where: {
            group: groups,
            ...(submittedDates ? { submittedAt: submittedDates } : {}),
          },
          _count: { _all: true },
        }),
      ]);
    return { proposals, proposalReviews, documents, titleRounds };
  },
};
