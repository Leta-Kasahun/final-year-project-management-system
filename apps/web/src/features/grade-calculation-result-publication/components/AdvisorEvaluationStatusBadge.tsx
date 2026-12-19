import {
  CheckCircle2,
  CircleDashed,
  Clock,
  FilePenLine,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { StatusBadge, type StatusTone } from "@/shared/components";
import { ADVISOR_EVALUATION_STATUS_LABELS } from "../constants/advisor-evaluation.constants";
import type { AdvisorEvaluationStatus } from "../types/advisor-evaluation.types";

type Status = AdvisorEvaluationStatus | "NOT_STARTED";

const STATUS_CONFIG: Record<Status, { tone: StatusTone; icon: LucideIcon }> = {
  NOT_STARTED: { tone: "neutral", icon: CircleDashed },
  DRAFT: { tone: "neutral", icon: FilePenLine },
  SUBMITTED: { tone: "info", icon: Clock },
  RETURNED: { tone: "danger", icon: RotateCcw },
  APPROVED: { tone: "success", icon: CheckCircle2 },
};

export function AdvisorEvaluationStatusBadge({ status }: { status: Status }) {
  const { tone, icon } = STATUS_CONFIG[status];
  return <StatusBadge label={ADVISOR_EVALUATION_STATUS_LABELS[status]} tone={tone} icon={icon} />;
}
