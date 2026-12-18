"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { ProjectTitleStatus, TitleRoundStatus } from "../types";
import { ROUND_STATUS_META, TITLE_STATUS_META } from "../utils";

interface TitleStatusBadgeProps {
  kind: "round" | "title";
  status: TitleRoundStatus | "NOT_STARTED" | ProjectTitleStatus;
}

export function TitleStatusBadge({ kind, status }: TitleStatusBadgeProps) {
  const meta =
    kind === "round"
      ? ROUND_STATUS_META[status as TitleRoundStatus | "NOT_STARTED"]
      : TITLE_STATUS_META[status as ProjectTitleStatus];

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
