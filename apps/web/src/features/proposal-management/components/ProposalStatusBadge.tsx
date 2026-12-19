import { Badge } from "@/components/ui/badge";
import type { ProposalDecision, ProposalStatus } from "../types";

const STATUS_CONFIG: Record<ProposalStatus, { label: string; className: string }> = {
  DRAFT: {
    label: "Draft",
    className: "border-[#E2E8F0] bg-[#F2F2F2] text-[#334155] hover:bg-[#F2F2F2]",
  },
  PENDING_REVIEW: {
    label: "Pending Review",
    className: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8] hover:bg-[#EAF7FE]",
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    className: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578] hover:bg-[#EAF0F6]",
  },
  APPROVED: {
    label: "Approved",
    className: "border-[#10B981] bg-[#ECFDF5] text-[#10B981] hover:bg-[#ECFDF5]",
  },
  REJECTED: {
    label: "Rejected",
    className: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEF2F2]",
  },
};

const DECISION_CONFIG: Record<ProposalDecision, { label: string; className: string }> = {
  APPROVE: {
    label: "Approved",
    className: "border-[#10B981] bg-[#ECFDF5] text-[#10B981] hover:bg-[#ECFDF5]",
  },
  REQUEST_REVISION: {
    label: "Revision Requested",
    className: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578] hover:bg-[#EAF0F6]",
  },
  REJECT: {
    label: "Rejected",
    className: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEF2F2]",
  },
};

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge className={`rounded-none border px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}

export function ProposalDecisionBadge({ decision }: { decision: ProposalDecision }) {
  const config = DECISION_CONFIG[decision];
  return (
    <Badge className={`rounded-none border px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
