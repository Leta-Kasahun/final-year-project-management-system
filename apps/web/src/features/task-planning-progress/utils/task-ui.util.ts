import type { SelectOption } from "@/shared/types";
import type { TaskHistoryItem, TaskPriority, TaskStatus } from "../types";

export const ALL_TASKS_FILTER = "ALL";

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

export const TASK_STATUS_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "BLOCKED", label: "Blocked" },
  { value: "COMPLETED", label: "Completed" },
];

export const TASK_STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_TASKS_FILTER, label: "All Statuses" },
  ...TASK_STATUS_SELECT_OPTIONS,
];

export const TASK_PRIORITY_SELECT_OPTIONS: readonly SelectOption[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

export const TASK_PRIORITY_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_TASKS_FILTER, label: "All Priorities" },
  ...TASK_PRIORITY_SELECT_OPTIONS,
];

export const TASK_OVERDUE_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_TASKS_FILTER, label: "All Deadlines" },
  { value: "true", label: "Overdue Only" },
  { value: "false", label: "On Track / Completed" },
];

export const TASK_WEEK_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: ALL_TASKS_FILTER, label: "All Weeks" },
  ...Array.from({ length: 16 }, (_, idx) => ({
    value: String(idx + 1),
    label: `Week ${idx + 1}`,
  })),
];

export function toLocalDateTimeInput(isoValue: string): string {
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return "";
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return adjusted.toISOString().slice(0, 16);
}

const ACTION_LABELS: Record<string, string> = {
  TASK_CREATED: "Created task",
  TASK_UPDATED: "Updated task",
  MEMBER_ASSIGNED: "Assigned member",
  MEMBER_REMOVED: "Removed member assignment",
  PROGRESS_ADDED: "Posted progress update",
  FEEDBACK_ADDED: "Added advisor feedback",
};

function formatScalar(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") {
    if (value in TASK_STATUS_LABELS) {
      return TASK_STATUS_LABELS[value as TaskStatus];
    }
    return value;
  }
  return String(value);
}

export function formatTaskHistorySummary(item: TaskHistoryItem): string {
  const baseLabel = ACTION_LABELS[item.action] ?? item.action;

  if (item.action === "TASK_UPDATED" && item.newValue) {
    const changes = Object.entries(item.newValue).map(([field, nextVal]) => {
      const prevVal = item.oldValue?.[field];
      return `${field}: ${formatScalar(prevVal)} → ${formatScalar(nextVal)}`;
    });
    if (changes.length > 0) {
      return `${baseLabel} (${changes.join(", ")})`;
    }
  }

  return baseLabel;
}

export function formatPriorityLabel(priority: TaskPriority): string {
  if (priority === "HIGH") return "High";
  if (priority === "MEDIUM") return "Medium";
  return "Low";
}
