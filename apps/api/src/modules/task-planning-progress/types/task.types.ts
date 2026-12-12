import type {
  TaskPriority,
  TaskProgressType,
  TaskStatus,
  UserRole,
} from "../../../generated/prisma/client.js";

export interface TaskActorContext {
  actorId: string;
  actorRole: UserRole;
  ipAddress: string | null;
  userAgent: string | null;
}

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
  assignedAt: Date;
  student: TaskUserSummary;
}

export interface TaskProgressItem {
  id: string;
  type: TaskProgressType;
  content: string;
  percentage: number | null;
  createdAt: Date;
  author: TaskUserSummary & { role: UserRole };
}

export interface TaskHistoryItem {
  id: string;
  action: string;
  oldValue: unknown;
  newValue: unknown;
  createdAt: Date;
  actor: TaskUserSummary & { role: UserRole };
}

export interface TaskSummary {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  description: string;
  reportingWeek: number;
  deadline: Date;
  priority: TaskPriority;
  status: TaskStatus;
  isOverdue: boolean;
  createdAt: Date;
  updatedAt: Date;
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

export interface TaskListResult {
  items: TaskSummary[];
  summary: TaskListSummaryCounts;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
