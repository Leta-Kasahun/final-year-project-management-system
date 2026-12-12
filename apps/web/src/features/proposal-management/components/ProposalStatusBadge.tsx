import type { ProposalStatus } from "../types";

interface ProposalStatusBadgeProps {
  status: ProposalStatus;
}

const STATUS_CONFIG: Record<ProposalStatus, { label: string; className: string }> = {
  PENDING_REVIEW: {
    label: "Pending Review",
    className: "bg-yellow-100 text-yellow-800 border-yellow-300",
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    className: "bg-orange-100 text-orange-800 border-orange-300",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-green-100 text-green-800 border-green-300",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-[#DC2626] text-white border-[#DC2626]",
  },
};

export function ProposalStatusBadge({ status }: ProposalStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-block px-3 py-1 text-sm font-medium border ${config.className}`}
    >
      {config.label}
    </span>
  );
}
