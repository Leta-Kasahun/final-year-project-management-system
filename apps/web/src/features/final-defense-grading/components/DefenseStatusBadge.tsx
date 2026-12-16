"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { DefenseStatus, GradeStatus } from "../types";
import { DEFENSE_STATUS_META, GRADE_STATUS_META } from "../utils";

interface DefenseStatusBadgeProps {
  kind: "defense" | "grade";
  status: DefenseStatus | GradeStatus;
}

export function DefenseStatusBadge({ kind, status }: DefenseStatusBadgeProps) {
  const meta =
    kind === "defense"
      ? DEFENSE_STATUS_META[status as DefenseStatus]
      : GRADE_STATUS_META[status as GradeStatus];

  return (
    <Badge
      className={cn(
        "rounded-none border font-medium hover:bg-transparent",
        meta.className,
      )}
    >
      {meta.label}
    </Badge>
  );
}
