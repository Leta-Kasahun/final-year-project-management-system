import type {
  AdvisorFeedbackType,
  TaskPriority,
  TaskStatus,
  UserRole,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../../../generated/prisma/client.js";

export interface SupervisionActorContext {
  readonly actorId: string;
  readonly actorRole: UserRole;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
}

export interface SupervisionUserSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly studentId: string | null;
  readonly username: string;
}

export interface SupervisionGroupMember {
  readonly id: string;
  readonly studentId: string;
  readonly studentUserId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly studentNumber: string | null;
  readonly isLeader: boolean;
}

export interface ApprovedTitleSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly fileName: string | null;
}

export interface ProposalSummary {
  readonly id: string;
  readonly status: string;
  readonly submittedAt: Date;
  readonly fileName: string | null;
  readonly fileUrl: string | null;
  readonly versionNumber: number | null;
}

export interface TaskProgressSnapshot {
  readonly total: number;
  readonly completed: number;
  readonly upcoming: number;
  readonly overdue: number;
}

export interface LatestReportSummary {
  readonly id: string;
  readonly reportingWeek: number;
  readonly status: WeeklyReportStatus;
  readonly overallProgress: WeeklyProgressAssessment;
  readonly updatedAt: Date;
}

export interface AssignedGroupSummary {
  readonly id: string;
  readonly name: string;
  readonly isActive: boolean;
  readonly academicCycle: { readonly id: string; readonly name: string };
  readonly members: readonly SupervisionGroupMember[];
  readonly approvedTitle: ApprovedTitleSummary | null;
  readonly proposal: ProposalSummary | null;
  readonly taskProgress: TaskProgressSnapshot;
  readonly latestReport: LatestReportSummary | null;
  readonly lastActivityAt: Date | null;
  readonly requiresAttention: boolean;
}

export interface AdvisorOverviewStats {
  readonly assignedGroups: number;
  readonly totalStudents: number;
  readonly activeGroups: number;
  readonly draftReports: number;
  readonly submittedReports: number;
  readonly overdueTasks: number;
  readonly groupsRequiringAttention: number;
}

export interface AdvisorOverview {
  readonly stats: AdvisorOverviewStats;
  readonly groups: readonly AssignedGroupSummary[];
}

export interface SupervisionTaskSummary {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly reportingWeek: number;
  readonly deadline: Date;
  readonly priority: TaskPriority;
  readonly status: TaskStatus;
  readonly isOverdue: boolean;
  readonly latestPercentage: number | null;
}

export interface StudentEvaluationDto {
  readonly id: string;
  readonly studentId: string;
  readonly student: SupervisionUserSummary;
  readonly completedWork: string | null;
  readonly incompleteWork: string | null;
  readonly accomplishments: string | null;
  readonly challenges: string | null;
  readonly rating: number | null;
  readonly feedback: string;
  readonly comments: string | null;
  readonly report: {
    readonly id: string;
    readonly reportingWeek: number;
    readonly status: WeeklyReportStatus;
  };
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface WeeklyReportSummary {
  readonly id: string;
  readonly groupId: string;
  readonly groupName: string;
  readonly advisorUserId: string;
  readonly advisorName: string;
  readonly academicCycle: { readonly id: string; readonly name: string };
  readonly reportingWeek: number;
  readonly periodStart: Date | null;
  readonly periodEnd: Date | null;
  readonly overallProgress: WeeklyProgressAssessment;
  readonly status: WeeklyReportStatus;
  readonly submittedAt: Date | null;
  readonly reviewedAt: Date | null;
  readonly evaluatedStudents: number;
  readonly totalStudents: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface WeeklyReportDetail extends WeeklyReportSummary {
  readonly advisorId: string;
  readonly accomplishments: string | null;
  readonly incompleteWork: string | null;
  readonly challenges: string | null;
  readonly recommendations: string | null;
  readonly overallAssessment: string | null;
  readonly reviewComments: string | null;
  readonly reviewedBy: SupervisionUserSummary | null;
  readonly evaluations: readonly StudentEvaluationDto[];
}

export interface GroupSupervisionDetail {
  readonly group: AssignedGroupSummary;
  readonly tasks: readonly SupervisionTaskSummary[];
  readonly reports: readonly WeeklyReportSummary[];
  readonly evaluations: readonly StudentEvaluationDto[];
  readonly feedback: readonly AdvisorFeedbackDto[];
}

export interface WeeklyReportListResult {
  readonly items: readonly WeeklyReportSummary[];
  readonly pagination: {
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
  };
}

export interface DepartmentOverviewStats {
  readonly totalReports: number;
  readonly awaitingReview: number;
  readonly reviewedReports: number;
  readonly draftReports: number;
  readonly missingReports: number;
  readonly concerningGroups: number;
  readonly reportingWeek: number | null;
}

export interface DepartmentFilterOption {
  readonly value: string;
  readonly label: string;
}

export interface DepartmentFilterOptions {
  readonly advisors: readonly DepartmentFilterOption[];
  readonly groups: readonly DepartmentFilterOption[];
  readonly cycles: readonly DepartmentFilterOption[];
  readonly weeks: readonly number[];
}

export interface DepartmentOverview {
  readonly stats: DepartmentOverviewStats;
  readonly recentSubmissions: readonly WeeklyReportSummary[];
  readonly filterOptions: DepartmentFilterOptions;
}

export interface AdvisorFeedbackDto {
  readonly id: string;
  readonly groupId: string;
  readonly groupName: string;
  readonly advisorUserId: string;
  readonly advisorName: string;
  readonly student: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
    readonly studentId: string | null;
  } | null;
  readonly weeklyReportId: string | null;
  readonly reportingWeek: number | null;
  readonly content: string;
  readonly type: AdvisorFeedbackType;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
