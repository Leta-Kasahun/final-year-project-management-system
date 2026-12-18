import {
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type { DepartmentOverviewQuery } from "../schemas/index.js";
import { supervisionReportSummarySelect } from "./supervision.selects.js";

function scopeWhere(
  query: DepartmentOverviewQuery,
): {
  academicCycleId?: string;
  reportingWeek?: number;
} {
  return {
    ...(query.cycleId ? { academicCycleId: query.cycleId } : {}),
    ...(query.reportingWeek ? { reportingWeek: query.reportingWeek } : {}),
  };
}

export const departmentQueryRepository = {
  findLatestReportingWeek(cycleId?: string) {
    return prisma.weeklyReport.findFirst({
      where: {
        ...(cycleId ? { academicCycleId: cycleId } : {}),
      },
      orderBy: { reportingWeek: "desc" },
      select: { reportingWeek: true },
    });
  },

  async countByStatus(query: DepartmentOverviewQuery) {
    const grouped = await prisma.weeklyReport.groupBy({
      by: ["status"],
      where: scopeWhere(query),
      _count: { _all: true },
    });

    const counts = new Map(
      grouped.map((item) => [item.status, item._count._all]),
    );

    return {
      total: grouped.reduce((sum, item) => sum + item._count._all, 0),
      draft: counts.get(WeeklyReportStatus.DRAFT) ?? 0,
      submitted: counts.get(WeeklyReportStatus.SUBMITTED) ?? 0,
      reviewed: counts.get(WeeklyReportStatus.REVIEWED) ?? 0,
    };
  },

  findRecentSubmissions(query: DepartmentOverviewQuery) {
    return prisma.weeklyReport.findMany({
      where: {
        ...scopeWhere(query),
        status: {
          in: [WeeklyReportStatus.SUBMITTED, WeeklyReportStatus.REVIEWED],
        },
      },
      orderBy: [{ submittedAt: "desc" }, { updatedAt: "desc" }],
      take: 6,
      select: supervisionReportSummarySelect,
    });
  },

  findActiveGroupIds(cycleId?: string) {
    return prisma.projectGroup.findMany({
      where: {
        isActive: true,
        ...(cycleId ? { academicCycleId: cycleId } : {}),
      },
      select: { id: true },
    });
  },

  findGroupIdsWithReports(reportingWeek: number, cycleId?: string) {
    return prisma.weeklyReport.findMany({
      where: {
        reportingWeek,
        status: {
          in: [WeeklyReportStatus.SUBMITTED, WeeklyReportStatus.REVIEWED],
        },
        ...(cycleId ? { academicCycleId: cycleId } : {}),
      },
      distinct: ["groupId"],
      select: { groupId: true },
    });
  },

  async countConcerningGroups(query: DepartmentOverviewQuery) {
    if (query.reportingWeek) {
      return prisma.weeklyReport.count({
        where: {
          ...scopeWhere(query),
          overallProgress: {
            in: [
              WeeklyProgressAssessment.NEEDS_ATTENTION,
              WeeklyProgressAssessment.AT_RISK,
            ],
          },
        },
      });
    }

    const latestPerGroup = await prisma.weeklyReport.findMany({
      where: {
        ...(query.cycleId ? { academicCycleId: query.cycleId } : {}),
      },
      distinct: ["groupId"],
      orderBy: { updatedAt: "desc" },
      select: { groupId: true, overallProgress: true },
    });

    return latestPerGroup.filter(
      (report) =>
        report.overallProgress === WeeklyProgressAssessment.NEEDS_ATTENTION ||
        report.overallProgress === WeeklyProgressAssessment.AT_RISK,
    ).length;
  },

  async findFilterOptions() {
    const [advisors, groups, cycles, weekRows] = await Promise.all([
      prisma.advisor.findMany({
        where: { user: { isActive: true } },
        orderBy: [{ user: { lastName: "asc" } }, { user: { firstName: "asc" } }],
        select: {
          id: true,
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.projectGroup.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.academicCycle.findMany({
        orderBy: { startDate: "desc" },
        select: { id: true, name: true },
      }),
      prisma.weeklyReport.findMany({
        distinct: ["reportingWeek"],
        orderBy: { reportingWeek: "desc" },
        take: 52,
        select: { reportingWeek: true },
      }),
    ]);

    return {
      advisors: advisors.map((advisor) => ({
        value: advisor.user.id,
        label: `${advisor.user.firstName} ${advisor.user.lastName}`.trim(),
      })),
      groups: groups.map((group) => ({ value: group.id, label: group.name })),
      cycles: cycles.map((cycle) => ({ value: cycle.id, label: cycle.name })),
      weeks: weekRows.map((row) => row.reportingWeek),
    };
  },
};
