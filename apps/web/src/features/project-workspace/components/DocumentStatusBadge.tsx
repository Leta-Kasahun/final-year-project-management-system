"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { DocumentStatus } from "../types";

const STATUS_META: Record<DocumentStatus, { label: string; className: string }> = {
  DRAFT: {
    label: "Draft",
    className: "border-[#E2E8F0] bg-[#F2F2F2] text-[#334155]",
  },
  SUBMITTED: {
    label: "Pending Review",
    className: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    className: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  },
  APPROVED: {
    label: "Approved",
    className: "border-[#10B981] bg-[#ECFDF5] text-[#10B981]",
  },
  UNDER_REVIEW: {
    label: "Rejected",
    className: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  },
};

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
}

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <Badge
      className={cn(
        "rounded-none border px-2.5 py-0.5 text-xs font-medium hover:bg-transparent",
        meta.className,
      )}
    >
      {meta.label}
    </Badge>
  );
}
