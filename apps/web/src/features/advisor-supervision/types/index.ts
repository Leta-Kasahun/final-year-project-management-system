import type { ApiResponse } from "@/shared/types";

export type WeeklyReportStatus = "DRAFT" | "SUBMITTED" | "REVIEWED";
export type WeeklyProgressAssessment =
  | "ON_TRACK"
  | "NEEDS_ATTENTION"
  | "AT_RISK";
export type AdvisorFeedbackType =
  | "OBSERVATION"
  | "FOLLOW_UP"
  | "RECOMMENDATION";
export type SupervisionTaskStatus =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "BLOCKED"
  | "COMPLETED";
export type SupervisionTaskPriority = "LOW" | "MEDIUM" | "HIGH";

export interface WeeklyRatingOption {
  value: number;
  label: string;
}

export interface WeeklyRatingScale {
  enabled: boolean;
  min: number | null;
  max: number | null;
  label: string;
  options: WeeklyRatingOption[];
}

export interface SupervisionConfig {
  ratingScale: WeeklyRatingScale;
}

export interface SupervisionUser {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
  username: string;
}

export interface SupervisionGroupMember {
  id: string;
  studentId: string;
  studentUserId: string;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  isLeader: boolean;
}

export interface SupervisionApprovedTitle {
  id: string;
  title: string;
  description: string;
  fileName: string | null;
}

export interface SupervisionProposal {
  id: string;
  status: string;
  submittedAt: string;
  fileName: string | null;
  fileUrl: string | null;
  versionNumber: number | null;
}

export interface TaskProgressSnapshot {
  total: number;
  completed: number;
  upcoming: number;
  overdue: number;
}

export interface LatestReportSummary {
  id: string;
  reportingWeek: number;
  status: WeeklyReportStatus;
  overallProgress: WeeklyProgressAssessment;
  updatedAt: string;
}

export interface AssignedGroupSummary {
  id: string;
  name: string;
  isActive: boolean;
  academicCycle: { id: string; name: string };
  members: SupervisionGroupMember[];
  approvedTitle: SupervisionApprovedTitle | null;
  proposal: SupervisionProposal | null;
  taskProgress: TaskProgressSnapshot;
  latestReport: LatestReportSummary | null;
  lastActivityAt: string | null;
  requiresAttention: boolean;
}

export interface AdvisorOverviewStats {
  assignedGroups: number;
  totalStudents: number;
  activeGroups: number;
  draftReports: number;
  submittedReports: number;
  overdueTasks: number;
  groupsRequiringAttention: number;
}

export interface AdvisorOverview {
  stats: AdvisorOverviewStats;
  groups: AssignedGroupSummary[];
}

export interface SupervisionTask {
  id: string;
  title: string;
  description: string;
  reportingWeek: number;
  deadline: string;
  priority: SupervisionTaskPriority;
  status: SupervisionTaskStatus;
  isOverdue: boolean;
  latestPercentage: number | null;
}

export interface StudentEvaluation {
  id: string;
  studentId: string;
  student: SupervisionUser;
  completedWork: string | null;
  incompleteWork: string | null;
  accomplishments: string | null;
  challenges: string | null;
  rating: number | null;
  feedback: string;
  comments: string | null;
  report: {
    id: string;
    reportingWeek: number;
    status: WeeklyReportStatus;
  };
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyReportSummary {
  id: string;
  groupId: string;
  groupName: string;
  advisorUserId: string;
  advisorName: string;
  academicCycle: { id: string; name: string };
  reportingWeek: number;
  periodStart: string | null;
  periodEnd: string | null;
  overallProgress: WeeklyProgressAssessment;
  status: WeeklyReportStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  evaluatedStudents: number;
  totalStudents: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyReportDetail extends WeeklyReportSummary {
  advisorId: string;
  accomplishments: string | null;
  incompleteWork: string | null;
  challenges: string | null;
  recommendations: string | null;
  overallAssessment: string | null;
  reviewComments: string | null;
  reviewedBy: SupervisionUser | null;
  evaluations: StudentEvaluation[];
}

export interface AdvisorFeedback {
  id: string;
  groupId: string;
  groupName: string;
  advisorUserId: string;
  advisorName: string;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    studentId: string | null;
  } | null;
  weeklyReportId: string | null;
  reportingWeek: number | null;
  content: string;
  type: AdvisorFeedbackType;
  createdAt: string;
  updatedAt: string;
}

export interface GroupSupervisionDetail {
  group: AssignedGroupSummary;
  tasks: SupervisionTask[];
  reports: WeeklyReportSummary[];
  evaluations: StudentEvaluation[];
  feedback: AdvisorFeedback[];
}

export interface ReportPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface WeeklyReportList {
  items: WeeklyReportSummary[];
  pagination: ReportPagination;
}

export interface DepartmentOverviewStats {
  totalReports: number;
  awaitingReview: number;
  reviewedReports: number;
  draftReports: number;
  missingReports: number;
  concerningGroups: number;
  reportingWeek: number | null;
}

export interface DepartmentFilterOption {
  value: string;
  label: string;
}

export interface DepartmentFilterOptions {
  advisors: DepartmentFilterOption[];
  groups: DepartmentFilterOption[];
  cycles: DepartmentFilterOption[];
  weeks: number[];
}

export interface DepartmentOverview {
  stats: DepartmentOverviewStats;
  recentSubmissions: WeeklyReportSummary[];
  filterOptions: DepartmentFilterOptions;
}

export interface ListReportsParams {
  groupId?: string;
  advisorUserId?: string;
  cycleId?: string;
  reportingWeek?: number;
  status?: WeeklyReportStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface DepartmentOverviewParams {
  cycleId?: string;
  reportingWeek?: number;
}

export interface CreateReportPayload {
  groupId: string;
  reportingWeek: number;
  periodStart?: string;
  periodEnd?: string;
  accomplishments?: string;
  incompleteWork?: string;
  challenges?: string;
  recommendations?: string;
  overallAssessment?: string;
  overallProgress?: WeeklyProgressAssessment;
}

export interface UpdateReportPayload {
  reportingWeek?: number;
  periodStart?: string | null;
  periodEnd?: string | null;
  accomplishments?: string;
  incompleteWork?: string;
  challenges?: string;
  recommendations?: string;
  overallAssessment?: string;
  overallProgress?: WeeklyProgressAssessment;
}

export interface EvaluationPayloadItem {
  studentId: string;
  completedWork?: string;
  incompleteWork?: string;
  accomplishments?: string;
  challenges?: string;
  rating?: number;
  feedback: string;
  comments?: string;
}

export interface SaveEvaluationsPayload {
  evaluations: EvaluationPayloadItem[];
}

export interface FeedbackListParams {
  groupId?: string;
  studentId?: string;
  weeklyReportId?: string;
}

export interface CreateFeedbackPayload {
  groupId: string;
  studentId?: string;
  weeklyReportId?: string;
  content: string;
  type: AdvisorFeedbackType;
}

export type SupervisionConfigResponse = ApiResponse<SupervisionConfig>;
export type AdvisorOverviewResponse = ApiResponse<AdvisorOverview>;
export type DepartmentOverviewResponse = ApiResponse<DepartmentOverview>;
export type GroupDetailResponse = ApiResponse<GroupSupervisionDetail>;
export type ReportListResponse = ApiResponse<WeeklyReportList>;
export type ReportDetailResponse = ApiResponse<{ report: WeeklyReportDetail }>;
export type FeedbackListResponse = ApiResponse<{ items: AdvisorFeedback[] }>;
export type FeedbackResponse = ApiResponse<{ feedback: AdvisorFeedback }>;
