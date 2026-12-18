"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { TaskPriority, TaskStatus } from "../types";
import {
  formatPriorityLabel,
  TASK_STATUS_LABELS,
} from "../utils/task-ui.util";

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  LOW: "border-border-default bg-bg-main text-text-secondary",
  MEDIUM: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  HIGH: "border-[#DC2626]/40 bg-[#FEF2F2] text-[#DC2626]",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  NOT_STARTED: "border-border-default bg-bg-main text-text-secondary",
  IN_PROGRESS: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  BLOCKED: "border-[#C2410C]/40 bg-[#FFF7ED] text-[#C2410C]",
  COMPLETED: "border-[#16A34A]/40 bg-[#F0FDF4] text-[#15803D]",
};

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge
      variant="outline"
      className={cn("rounded-none font-medium", PRIORITY_STYLES[priority])}
    >
      {formatPriorityLabel(priority)}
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
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge
        variant="outline"
        className={cn("rounded-none font-medium", STATUS_STYLES[status])}
      >
        {TASK_STATUS_LABELS[status]}
      </Badge>
      {isOverdue ? (
        <Badge
          variant="outline"
          className="rounded-none border-[#DC2626]/40 bg-[#FEF2F2] font-medium text-[#DC2626]"
        >
          Overdue
        </Badge>
      ) : null}
    </div>
  );
}
