"use client";

import type { TaskPriority, TaskStatus } from "../types";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
  MEDIUM: "border-[#BAE6FD] bg-[#EAF7FE] text-[#0369A1]",
  HIGH: "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  NOT_STARTED: "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]",
  IN_PROGRESS: "border-[#BAE6FD] bg-[#EAF7FE] text-[#0369A1]",
  BLOCKED: "border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]",
  COMPLETED: "border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]",
};

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}
    >
      {priority}
    </span>
  );
}

export function TaskStatusBadge({
  status,
  isOverdue,
}: {
  status: TaskStatus;
  isOverdue?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
      >
        {STATUS_LABELS[status]}
      </span>
      {isOverdue ? (
        <span className="inline-flex items-center border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-xs font-medium text-[#DC2626]">
          Overdue
        </span>
      ) : null}
    </div>
  );
}
