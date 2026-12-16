"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib";
import type { DocumentStatus } from "../types";

const STATUS_META: Record<DocumentStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "border-[#3A5578] bg-transparent text-[#3A5578]" },
  SUBMITTED: { label: "Submitted", className: "border-[#48B5E8] bg-transparent text-[#48B5E8]" },
  UNDER_REVIEW: { label: "Under Review", className: "border-[#D97706] bg-transparent text-[#D97706]" },
  APPROVED: { label: "Approved", className: "border-[#16A34A] bg-transparent text-[#16A34A]" },
  REVISION_REQUESTED: { label: "Revision Requested", className: "border-[#DC2626] bg-transparent text-[#DC2626]" },
};

interface DocumentStatusBadgeProps {
  status: DocumentStatus;
}

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <Badge className={cn("rounded-none border font-medium hover:bg-transparent", meta.className)}>
      {meta.label}
    </Badge>
  );
}
