import {
  ProjectGroupStatus,
  UserRole,
  type Prisma,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/index.js";
import type {
  PaginatedAcademicYearQuery,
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
    ...(query.academicYearId ? { academicYearId: query.academicYearId } : {}),
    ...(advisorId ? { advisorId } : {}),
  };
}

export const reportingRepository = {
  listAcademicYears() {
    return prisma.academicYear.findMany({
      orderBy: { startsAt: "desc" },
      select: { id: true, name: true, startsAt: true, endsAt: true },
    });
  },

  findAcademicYear(id: string) {
    return prisma.academicYear.findUnique({
      where: { id },
      select: { id: true, name: true, startsAt: true, endsAt: true },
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
      submissionStatuses,
      progressStatuses,
    ] = await Promise.all([
      prisma.projectGroup.count({ where: groups }),
      prisma.projectGroup.count({
        where: { ...groups, status: ProjectGroupStatus.ACTIVE },
      }),
      prisma.user.count({
        where: {
          role: UserRole.STUDENT,
          groupMemberships: { some: { group: groups } },
        },
      }),
      prisma.user.count({
        where: {
          role: UserRole.ADVISOR,
          advisedGroups: { some: groups },
        },
      }),
      prisma.projectSubmission.groupBy({
        by: ["status"],
        where: {
          group: groups,
          ...(submissionDates ? { submittedAt: submissionDates } : {}),
        },
        _count: { _all: true },
      }),
      prisma.groupProgressReport.groupBy({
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
      submissionStatuses,
      progressStatuses,
    };
  },

  async listGroupProgress(
    query: PaginatedReportingQuery,
    advisorId?: string,
  ) {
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
          projectTitle: true,
          status: true,
          advisor: {
            select: { id: true, firstName: true, lastName: true },
          },
          _count: { select: { members: true } },
          progressReports: {
            where: reportDates ? { weekStartingAt: reportDates } : {},
            orderBy: { weekStartingAt: "desc" },
            take: 1,
            select: {
              weekStartingAt: true,
              progressPercentage: true,
              summary: true,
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
            groupMemberships: { some: { group: groups } },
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
          groupMemberships: {
            where: { group: groups },
            select: {
              group: {
                select: {
                  id: true,
                  name: true,
                  projectTitle: true,
                  academicYear: { select: { id: true, name: true } },
                },
              },
            },
          },
          studentAssessments: {
            where: {
              group: groups,
              ...(assessmentDates ? { assessedAt: assessmentDates } : {}),
            },
            orderBy: { assessedAt: "desc" },
            select: {
              id: true,
              type: true,
              score: true,
              maximumScore: true,
              assessedAt: true,
              group: { select: { id: true, name: true } },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  },

  async listAdvisorWorkload(
    query: PaginatedAcademicYearQuery,
    advisorId?: string,
  ) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.UserWhereInput = {
      role: UserRole.ADVISOR,
      ...(advisorId ? { id: advisorId } : {}),
    };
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
          advisedGroups: {
            where: groupWhere(query),
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              status: true,
              _count: { select: { members: true } },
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
    const [submissions, reviews] = await Promise.all([
      prisma.projectSubmission.groupBy({
        by: ["type", "status"],
        where: {
          group: groups,
          ...(submittedDates ? { submittedAt: submittedDates } : {}),
        },
        _count: { _all: true },
      }),
      prisma.approvalReview.groupBy({
        by: ["decision"],
        where: {
          submission: { group: groups },
          ...(reviewedDates ? { reviewedAt: reviewedDates } : {}),
        },
        _count: { _all: true },
      }),
    ]);
    return { submissions, reviews };
  },
};
