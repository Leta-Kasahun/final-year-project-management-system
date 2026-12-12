import type { UserRole } from "@/constants";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "BLOCKED" | "COMPLETED";
export type TaskProgressType = "STUDENT_UPDATE" | "ADVISOR_FEEDBACK";

export interface TaskUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  studentId: string | null;
}

export interface TaskAssignmentItem {
  id: string;
  groupMemberId: string;
  assignedAt: string;
  student: TaskUserSummary;
}

export interface TaskProgressItem {
  id: string;
  type: TaskProgressType;
  content: string;
  percentage: number | null;
  createdAt: string;
  author: TaskUserSummary & { role: UserRole };
}

export interface TaskHistoryItem {
  id: string;
  action: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
  actor: TaskUserSummary & { role: UserRole };
}

export interface TaskSummary {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  description: string;
  reportingWeek: number;
  deadline: string;
  priority: TaskPriority;
  status: TaskStatus;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: TaskUserSummary;
  assignments: TaskAssignmentItem[];
  progressCount: number;
  latestPercentage: number | null;
}

export interface TaskDetail extends TaskSummary {
  progress: TaskProgressItem[];
  history: TaskHistoryItem[];
}

export interface AccessibleGroupMember {
  groupMemberId: string;
  isLeader: boolean;
  student: TaskUserSummary;
}

export interface AccessibleTaskGroup {
  id: string;
  name: string;
  academicCycleName: string;
  members: AccessibleGroupMember[];
}

export interface TaskListSummaryCounts {
  total: number;
  upcoming: number;
  completed: number;
  overdue: number;
}

export interface TaskListResponse {
  success: boolean;
  data: {
    items: TaskSummary[];
    summary: TaskListSummaryCounts;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface TaskDetailResponse {
  success: boolean;
  message?: string;
  data: { task: TaskDetail };
}

export interface AccessibleGroupsResponse {
  success: boolean;
  data: { groups: AccessibleTaskGroup[] };
}

export interface ListTasksParams {
  groupId?: string;
  reportingWeek?: number;
  priority?: TaskPriority;
  status?: TaskStatus;
  overdue?: "true" | "false";
  search?: string;
  page?: number;
  limit?: number;
}

export interface CreateTaskPayload {
  groupId: string;
  title: string;
  description: string;
  reportingWeek: number;
  deadline: string;
  priority: TaskPriority;
  assigneeMemberIds?: string[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  reportingWeek?: number;
  deadline?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}
