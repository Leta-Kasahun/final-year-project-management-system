"use client";

import { APPEAL_CORRECTION_LABELS, APPEAL_STATUS_LABELS } from "../constants/appeal.constants";
import type { AppealCorrectionStatus, AppealStatus } from "../types/appeal.types";

const STATUS_STYLES: Record<AppealStatus, string> = {
  SUBMITTED: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  RETURNED_FOR_INFORMATION: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  UNDER_REVIEW: "border-[#3A5578] bg-[#F2F2F2] text-[#0F172A]",
  APPROVED: "border-[#3A5578] bg-[#3A5578] text-white",
  PARTIALLY_APPROVED: "border-[#48B5E8] bg-[#EAF7FE] text-[#0F172A]",
  REJECTED: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  CLOSED: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
};

export function AppealStatusBadge({ status }: { status: AppealStatus }) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium whitespace-nowrap rounded-none ${STATUS_STYLES[status]}`}
    >
      {APPEAL_STATUS_LABELS[status]}
    </span>
  );
}

const CORRECTION_STYLES: Record<AppealCorrectionStatus, string> = {
  NOT_REQUIRED: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
  PENDING: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  COMPLETED: "border-[#3A5578] bg-[#3A5578] text-white",
  FAILED: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
};

export function AppealCorrectionBadge({ status }: { status: AppealCorrectionStatus }) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-xs font-medium whitespace-nowrap rounded-none ${CORRECTION_STYLES[status]}`}
    >
      {APPEAL_CORRECTION_LABELS[status]}
    </span>
  );
}
