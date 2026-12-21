"use client";

import type { TaskPriority, TaskStatus } from "../types";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
  MEDIUM: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  HIGH: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  NOT_STARTED: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
  IN_PROGRESS: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  BLOCKED: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  COMPLETED: "border-[#3A5578] bg-[#3A5578] text-white",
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
        <span className="inline-flex items-center border border-[#DC2626] bg-[#FEF2F2] px-2 py-0.5 text-xs font-medium text-[#DC2626]">
          Overdue
        </span>
      ) : null}
    </div>
  );
}
