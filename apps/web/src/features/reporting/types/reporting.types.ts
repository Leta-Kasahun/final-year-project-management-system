import type { PaginationMetadata } from "@/shared/types";

export interface AcademicYearOption {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
}

export interface ReportingFilters {
  academicYearId?: string;
  from?: string;
  to?: string;
}

export interface PaginatedReportingFilters extends ReportingFilters {
  page: number;
  limit: number;
}

export interface ReportingPage<T> {
  data: readonly T[];
  pagination: PaginationMetadata;
}

export type ReportExportType =
  | "department-overview"
  | "group-progress"
  | "student-performance"
  | "advisor-workload"
  | "submissions-and-approvals";
export type ReportExportFormat = "csv" | "xlsx";

export interface DepartmentOverview {
  totals: {
    groups: number;
    activeGroups: number;
    students: number;
    advisors: number;
    submissions: number;
    progressReports: number;
  };
  submissionsByStatus: Record<
    "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REVISION_REQUIRED" | "REJECTED",
    number
  >;
  progressReportsByStatus: Record<
    "SUBMITTED" | "REVIEWED" | "NEEDS_REVISION",
    number
  >;
}

export interface GroupProgressItem {
  id: string;
  name: string;
  projectTitle: string | null;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  advisor: { id: string; firstName: string; lastName: string } | null;
  memberCount: number;
  latestReport: {
    weekStartingAt: string;
    progressPercentage: number;
    summary: string;
    status: "SUBMITTED" | "REVIEWED" | "NEEDS_REVISION";
    submittedAt: string;
  } | null;
}

export interface StudentPerformanceItem {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    studentId: string | null;
  };
  groups: {
    id: string;
    name: string;
    projectTitle: string | null;
    academicYear: { id: string; name: string };
  }[];
  assessments: {
    id: string;
    type: "PROPOSAL" | "FINAL_DEFENSE" | "OTHER";
    score: number;
    maximumScore: number;
    scorePercentage: number;
    assessedAt: string;
    group: { id: string; name: string };
  }[];
  averageScorePercentage: number | null;
}

export interface AdvisorWorkloadItem {
  advisor: { id: string; firstName: string; lastName: string };
  groupCount: number;
  activeGroupCount: number;
  studentCount: number;
  groups: {
    id: string;
    name: string;
    status: "ACTIVE" | "COMPLETED" | "CANCELLED";
    studentCount: number;
  }[];
}

export interface SubmissionApprovalStats {
  totals: { submissions: number; reviews: number };
  submissionsByTypeAndStatus: {
    type: "TITLE" | "PROPOSAL" | "SRS" | "FINAL_REPORT" | "OTHER";
    status:
      | "SUBMITTED"
      | "UNDER_REVIEW"
      | "APPROVED"
      | "REVISION_REQUIRED"
      | "REJECTED";
    count: number;
  }[];
  approvalsByDecision: {
    APPROVED: number;
    REVISION_REQUIRED: number;
    REJECTED: number;
  };
}
