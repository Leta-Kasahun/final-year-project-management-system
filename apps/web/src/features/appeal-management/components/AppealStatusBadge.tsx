"use client";

import { APPEAL_CORRECTION_LABELS, APPEAL_STATUS_LABELS } from "../constants/appeal.constants";
import type { AppealCorrectionStatus, AppealStatus } from "../types/appeal.types";

const STATUS_STYLES: Record<AppealStatus, string> = {
  SUBMITTED: "border-brand-primary bg-bg-active text-accent",
  RETURNED_FOR_INFORMATION: "border-amber-500 bg-amber-50 text-amber-800",
  UNDER_REVIEW: "border-accent bg-accent/10 text-accent",
  APPROVED: "border-status-success bg-emerald-50 text-emerald-800",
  PARTIALLY_APPROVED: "border-brand-primary bg-bg-active text-text-primary",
  REJECTED: "border-status-error bg-red-50 text-status-error",
  CLOSED: "border-border-default bg-bg-main text-text-secondary",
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
  NOT_REQUIRED: "border-border-default bg-bg-main text-text-secondary",
  PENDING: "border-amber-500 bg-amber-50 text-amber-800",
  COMPLETED: "border-status-success bg-emerald-50 text-emerald-800",
  FAILED: "border-status-error bg-red-50 text-status-error",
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
