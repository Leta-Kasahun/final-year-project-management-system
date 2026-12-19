import { Badge } from "@/components/ui/badge";
import type {
  AdvisorFeedbackType,
  SupervisionTaskStatus,
  WeeklyProgressAssessment,
  WeeklyReportStatus,
} from "../types";

const BASE = "rounded-none px-2 py-0.5 text-xs font-medium whitespace-nowrap";

const REPORT_STATUS_STYLES: Record<WeeklyReportStatus, string> = {
  DRAFT: "border-border-default bg-bg-main text-text-secondary",
  SUBMITTED: "border-brand-primary bg-[#EAF7FE] text-[#279FD8]",
  REVIEWED: "border-[#10B981] bg-[#ECFDF5] text-[#059669]",
};

const PROGRESS_STYLES: Record<WeeklyProgressAssessment, string> = {
  ON_TRACK: "border-[#10B981] bg-[#ECFDF5] text-[#059669]",
  NEEDS_ATTENTION: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  AT_RISK: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
};

const TASK_STATUS_STYLES: Record<SupervisionTaskStatus, string> = {
  NOT_STARTED: "border-border-default bg-bg-main text-text-secondary",
  IN_PROGRESS: "border-brand-primary bg-[#EAF7FE] text-[#279FD8]",
  BLOCKED: "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]",
  COMPLETED: "border-[#10B981] bg-[#ECFDF5] text-[#059669]",
};

const FEEDBACK_TYPE_STYLES: Record<AdvisorFeedbackType, string> = {
  OBSERVATION: "border-brand-primary bg-[#EAF7FE] text-[#279FD8]",
  FOLLOW_UP: "border-[#3A5578] bg-[#EAF0F6] text-[#3A5578]",
  RECOMMENDATION: "border-[#10B981] bg-[#ECFDF5] text-[#059669]",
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
    <Badge variant="outline" className={`${BASE} ${REPORT_STATUS_STYLES[status]}`}>
      {formatLabel(status)}
    </Badge>
  );
}

export function ProgressBadge({
  progress,
}: {
  progress: WeeklyProgressAssessment;
}) {
  return (
    <Badge variant="outline" className={`${BASE} ${PROGRESS_STYLES[progress]}`}>
      {formatLabel(progress)}
    </Badge>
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
    <Badge
      variant="outline"
      className={`${BASE} ${
        isOverdue
          ? "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]"
          : TASK_STATUS_STYLES[status]
      }`}
    >
      {isOverdue ? "Overdue" : formatLabel(status)}
    </Badge>
  );
}

export function FeedbackTypeBadge({ type }: { type: AdvisorFeedbackType }) {
  return (
    <Badge
      variant="outline"
      className={`${BASE} ${FEEDBACK_TYPE_STYLES[type]}`}
    >
      {formatLabel(type)}
    </Badge>
  );
}

export function AttentionBadge() {
  return (
    <Badge
      variant="outline"
      className={`${BASE} border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]`}
    >
      Needs Attention
    </Badge>
  );
}
