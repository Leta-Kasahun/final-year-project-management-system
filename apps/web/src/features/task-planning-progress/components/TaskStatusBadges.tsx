"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { TaskPriority, TaskStatus } from "../types";

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B] hover:bg-[#F2F2F2]",
  MEDIUM: "border-[#E2E8F0] bg-[#F2F2F2] text-[#0F172A] hover:bg-[#F2F2F2]",
  HIGH: "border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEF2F2]",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not Started",
  IN_PROGRESS: "In Progress",
  BLOCKED: "Blocked",
  COMPLETED: "Completed",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  NOT_STARTED: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B] hover:bg-[#F2F2F2]",
  IN_PROGRESS: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578] hover:bg-[#EAF7FE]",
  BLOCKED: "border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEF2F2]",
  COMPLETED: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578] hover:bg-[#EAF7FE]",
};

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge
      className={cn(
        "rounded-none border font-medium",
        PRIORITY_STYLES[priority],
      )}
    >
      {PRIORITY_LABELS[priority]}
    </Badge>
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
    <div className="flex items-center gap-2 whitespace-nowrap">
      <Badge
        className={cn(
          "rounded-none border font-medium",
          STATUS_STYLES[status],
        )}
      >
        {STATUS_LABELS[status]}
      </Badge>
      {isOverdue ? (
        <span className="text-xs font-medium text-[#DC2626]">Overdue</span>
      ) : null}
    </div>
  );
}
