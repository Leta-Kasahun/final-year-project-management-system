import { UserRole } from "../../../generated/prisma/client.js";
import {
  BadRequestError,
  ForbiddenError,
  buildReportCsv,
  buildReportWorkbook,
} from "../../../shared/index.js";
import { reportingService } from "./reporting.service.js";
import type {
  ReportExportQuery,
  ReportExportType,
  ReportingActor,
} from "../types/reporting.types.js";
import type { ReportExportCell, ReportExportSheet } from "../../../shared/utils/excel.util.js";

const EXPORT_PAGE_SIZE = 100;
const MAX_EXPORT_ROWS = 10_000;

interface PageResult<T> {
  data: readonly T[];
  pagination: { total: number; totalPages: number };
}

function assertReportAccess(report: ReportExportType, role: UserRole) {
  const allowed =
    role === UserRole.SUPER_ADMIN ||
    role === UserRole.DEPARTMENT_HEAD ||
    (report === "group-progress" &&
      role === UserRole.ADVISOR) ||
    (report === "student-performance" && role === UserRole.ADVISOR) ||
    (report === "student-performance" && role === UserRole.STUDENT) ||
    (report === "advisor-workload" && role === UserRole.ADVISOR) ||
    (report === "submissions-and-approvals" &&
      (role === UserRole.EXAMINER_COMMITTEE ||
        role === UserRole.PROPOSAL_COMMITTEE));
  if (!allowed) throw new ForbiddenError();
}

async function collectAllPages<T>(
  getPage: (page: number, limit: number) => Promise<PageResult<T>>,
): Promise<readonly T[]> {
  const firstPage = await getPage(1, EXPORT_PAGE_SIZE);
  if (firstPage.pagination.total > MAX_EXPORT_ROWS) {
    throw new BadRequestError(
      `This export exceeds the ${MAX_EXPORT_ROWS.toLocaleString()} row limit. Add filters and try again.`,
    );
  }

  const rows = [...firstPage.data];
  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await getPage(page, EXPORT_PAGE_SIZE);
    rows.push(...result.data);
  }
  return rows;
}

function createSheet(
  name: string,
  columns: readonly string[],
  rows: readonly Readonly<Record<string, ReportExportCell>>[],
): ReportExportSheet {
  return { name, columns, rows };
}

async function departmentOverviewSheet(
  filters: Omit<ReportExportQuery, "format">,
): Promise<ReportExportSheet> {
  const report = await reportingService.getDepartmentOverview(filters);
  const rows: Readonly<Record<string, ReportExportCell>>[] = [
    { Metric: "Groups", Value: report.totals.groups },
    { Metric: "Active groups", Value: report.totals.activeGroups },
    { Metric: "Students in groups", Value: report.totals.students },
    { Metric: "Assigned advisors", Value: report.totals.advisors },
    { Metric: "Submissions", Value: report.totals.submissions },
    { Metric: "Weekly progress reports", Value: report.totals.progressReports },
    ...Object.entries(report.submissionsByStatus).map(([status, count]) => ({
      Metric: `Submission: ${status.replaceAll("_", " ")}`,
      Value: count,
    })),
    ...Object.entries(report.progressReportsByStatus).map(([status, count]) => ({
      Metric: `Progress report: ${status.replaceAll("_", " ")}`,
      Value: count,
    })),
  ];
  return createSheet("Department Overview", ["Metric", "Value"], rows);
}

async function groupProgressSheet(
  filters: Omit<ReportExportQuery, "format">,
  actor: ReportingActor,
): Promise<ReportExportSheet> {
  const groups = await collectAllPages((page, limit) =>
    reportingService.getGroupProgress({ ...filters, page, limit }, actor),
  );
  const rows = groups.map((group) => ({
    "Group Name": group.name,
    "Project Title": group.projectTitle ?? "",
    Advisor: group.advisor
      ? `${group.advisor.firstName} ${group.advisor.lastName}`
      : "",
    Students: group.memberCount,
    Status: group.status,
    "Week Starting": group.latestReport?.weekStartingAt.toISOString() ?? "",
    "Progress (%)": group.latestReport?.progressPercentage ?? "",
    "Report Status": group.latestReport?.status ?? "",
    "Report Summary": group.latestReport?.summary ?? "",
  }));
  return createSheet(
    "Group Progress",
    [
      "Group Name",
      "Project Title",
      "Advisor",
      "Students",
      "Status",
      "Week Starting",
      "Progress (%)",
      "Report Status",
      "Report Summary",
    ],
    rows,
  );
}

async function studentPerformanceSheet(
  filters: Omit<ReportExportQuery, "format">,
  actor: ReportingActor,
): Promise<ReportExportSheet> {
  const students = await collectAllPages((page, limit) =>
    reportingService.getStudentPerformance(
      { ...filters, page, limit },
      actor,
    ),
  );
  const rows: Readonly<Record<string, ReportExportCell>>[] = [];
  for (const item of students) {
    const base = {
      "Student Name": `${item.student.firstName} ${item.student.lastName}`,
      "Student ID": item.student.studentId ?? "",
      Groups: item.groups.map((group) => group.name).join("; "),
      "Average Score (%)": item.averageScorePercentage ?? "",
    };
    if (item.assessments.length === 0) {
      rows.push({ ...base, Assessment: "", Score: "", "Score (%)": "" });
      continue;
    }
    for (const assessment of item.assessments) {
      rows.push({
        ...base,
        Assessment: assessment.type,
        Score: `${assessment.score}/${assessment.maximumScore}`,
        "Score (%)": assessment.scorePercentage,
      });
    }
  }
  return createSheet(
    "Student Performance",
    [
      "Student Name",
      "Student ID",
      "Groups",
      "Assessment",
      "Score",
      "Score (%)",
      "Average Score (%)",
    ],
    rows,
  );
}

async function advisorWorkloadSheet(
  filters: Omit<ReportExportQuery, "format">,
  actor: ReportingActor,
): Promise<ReportExportSheet> {
  if (filters.from || filters.to) {
    throw new BadRequestError(
      "Date filters are not supported for advisor workload exports",
    );
  }
  const advisors = await collectAllPages((page, limit) =>
    reportingService.getAdvisorWorkload({ ...filters, page, limit }, actor),
  );
  const rows: Readonly<Record<string, ReportExportCell>>[] = [];
  for (const item of advisors) {
    const base = {
      Advisor: `${item.advisor.firstName} ${item.advisor.lastName}`,
      "Group Count": item.groupCount,
      "Active Group Count": item.activeGroupCount,
      "Student Count": item.studentCount,
    };
    if (item.groups.length === 0) {
      rows.push({ ...base, Group: "", "Group Status": "" });
      continue;
    }
    for (const group of item.groups) {
      rows.push({
        ...base,
        Group: group.name,
        "Group Status": group.status,
      });
    }
  }
  return createSheet(
    "Advisor Workload",
    [
      "Advisor",
      "Group Count",
      "Active Group Count",
      "Student Count",
      "Group",
      "Group Status",
    ],
    rows,
  );
}

async function submissionApprovalSheet(
  filters: Omit<ReportExportQuery, "format">,
): Promise<ReportExportSheet> {
  const report = await reportingService.getSubmissionApprovalStats(filters);
  const rows: Readonly<Record<string, ReportExportCell>>[] = [
    ...report.submissionsByTypeAndStatus.map((row) => ({
      "Record Type": "Submission",
      Type: row.type,
      "Status or Decision": row.status,
      Count: row.count,
    })),
    ...Object.entries(report.approvalsByDecision).map(([decision, count]) => ({
      "Record Type": "Review decision",
      Type: "",
      "Status or Decision": decision,
      Count: count,
    })),
  ];
  return createSheet(
    "Submissions and Approvals",
    ["Record Type", "Type", "Status or Decision", "Count"],
    rows,
  );
}

export const reportingExportService = {
  async generate(
    report: ReportExportType,
    query: ReportExportQuery,
    actor: ReportingActor,
  ) {
    assertReportAccess(report, actor.role);
    const { format, ...filters } = query;
    let sheet: ReportExportSheet;
    switch (report) {
      case "department-overview":
        sheet = await departmentOverviewSheet(filters);
        break;
      case "group-progress":
        sheet = await groupProgressSheet(filters, actor);
        break;
      case "student-performance":
        sheet = await studentPerformanceSheet(filters, actor);
        break;
      case "advisor-workload":
        sheet = await advisorWorkloadSheet(filters, actor);
        break;
      case "submissions-and-approvals":
        sheet = await submissionApprovalSheet(filters);
        break;
    }
    if (sheet.rows.length > MAX_EXPORT_ROWS) {
      throw new BadRequestError(
        `This export exceeds the ${MAX_EXPORT_ROWS.toLocaleString()} row limit. Add filters and try again.`,
      );
    }

    return {
      buffer:
        format === "csv"
          ? buildReportCsv(sheet)
          : buildReportWorkbook([sheet]),
      contentType:
        format === "csv"
          ? "text/csv; charset=utf-8"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      filename: `${report}-${new Date().toISOString().slice(0, 10)}.${format}`,
    };
  },
};
