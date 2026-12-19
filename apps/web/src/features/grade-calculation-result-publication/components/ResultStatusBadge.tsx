import { CheckCircle2, FileCheck, FilePenLine, type LucideIcon } from "lucide-react";
import { StatusBadge, type StatusTone } from "@/shared/components";
import type { ResultStatus } from "../types/result.types";
import { RESULT_STATUS_LABELS } from "../utils/result-display";

const RESULT_STATUS_CONFIG: Record<ResultStatus, { tone: StatusTone; icon: LucideIcon }> = {
  DRAFT: { tone: "neutral", icon: FilePenLine },
  FINALIZED: { tone: "info", icon: FileCheck },
  PUBLISHED: { tone: "success", icon: CheckCircle2 },
};

export function ResultStatusBadge({ status }: { status: ResultStatus }) {
  const { tone, icon } = RESULT_STATUS_CONFIG[status];
  return <StatusBadge label={RESULT_STATUS_LABELS[status]} tone={tone} icon={icon} />;
}
