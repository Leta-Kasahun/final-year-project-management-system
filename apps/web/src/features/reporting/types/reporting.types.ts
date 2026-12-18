import type { PaginationMetadata } from "@/shared/types";

export interface AcademicCycleOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export interface ReportingFilters {
  academicCycleId?: string;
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
    | "DRAFT"
    | "SUBMITTED"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "REVISION_REQUIRED"
    | "REJECTED",
    number
  >;
  progressReportsByStatus: Record<
    "DRAFT" | "SUBMITTED" | "REVIEWED",
    number
  >;
}

export interface GroupProgressItem {
  id: string;
  name: string;
  projectTitle: string | null;
  status: "ACTIVE" | "INACTIVE";
  advisor: { id: string; firstName: string; lastName: string } | null;
  memberCount: number;
  latestReport: {
    reportingWeek: number;
    overallProgress: "ON_TRACK" | "NEEDS_ATTENTION" | "AT_RISK";
    summary: string | null;
    status: "SUBMITTED" | "REVIEWED";
    submittedAt: string | null;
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
    academicCycle: { id: string; name: string };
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
    status: "ACTIVE" | "INACTIVE";
    studentCount: number;
  }[];
}

export interface SubmissionApprovalStats {
  totals: { submissions: number; reviews: number };
  submissionsByTypeAndStatus: {
    type: "TITLE" | "PROPOSAL" | "SRS" | "FINAL_REPORT" | "OTHER";
    status:
      | "DRAFT"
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
