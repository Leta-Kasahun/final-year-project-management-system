import type {
  AdvisorFeedbackType,
  SupervisionTaskStatus,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../types";

const BASE =
  "inline-flex items-center border px-2 py-0.5 text-xs font-medium whitespace-nowrap";

const REPORT_STATUS_STYLES: Record<WeeklyReportStatus, string> = {
  DRAFT: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
  SUBMITTED: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  REVIEWED: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578]",
};

const PROGRESS_STYLES: Record<WeeklyProgressAssessment, string> = {
  ON_TRACK: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578]",
  NEEDS_ATTENTION: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  AT_RISK: "border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626]",
};

const TASK_STATUS_STYLES: Record<SupervisionTaskStatus, string> = {
  NOT_STARTED: "border-[#E2E8F0] bg-[#F2F2F2] text-[#64748B]",
  IN_PROGRESS: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  BLOCKED: "border-[#E2E8F0] bg-[#FEF2F2] text-[#DC2626]",
  COMPLETED: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578]",
};

const FEEDBACK_TYPE_STYLES: Record<AdvisorFeedbackType, string> = {
  OBSERVATION: "border-[#48B5E8] bg-[#EAF7FE] text-[#279FD8]",
  FOLLOW_UP: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  RECOMMENDATION: "border-[#E2E8F0] bg-[#EAF7FE] text-[#3A5578]",
};

export function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function ReportStatusBadge({ status }: { status: WeeklyReportStatus }) {
  return (
    <span className={`${BASE} ${REPORT_STATUS_STYLES[status]}`}>
      {formatLabel(status)}
    </span>
  );
}

export function ProgressBadge({
  progress,
}: {
  progress: WeeklyProgressAssessment;
}) {
  return (
    <span className={`${BASE} ${PROGRESS_STYLES[progress]}`}>
      {formatLabel(progress)}
    </span>
  );
}

export function SupervisionTaskStatusBadge({
  status,
  isOverdue = false,
}: {
  status: SupervisionTaskStatus;
  isOverdue?: boolean;
}) {
  return (
    <span className={`${BASE} ${TASK_STATUS_STYLES[status]}`}>
      {isOverdue ? "Overdue" : formatLabel(status)}
    </span>
  );
}

export function FeedbackTypeBadge({ type }: { type: AdvisorFeedbackType }) {
  return (
    <span className={`${BASE} ${FEEDBACK_TYPE_STYLES[type]}`}>
      {formatLabel(type)}
    </span>
  );
}

export function AttentionBadge() {
  return (
    <span className={`${BASE} border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]`}>
      Needs Attention
    </span>
  );
}
