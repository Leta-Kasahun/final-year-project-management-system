import { Badge } from "@/components/ui/badge";
import type { ResultStatus } from "../types/result.types";
import { RESULT_STATUS_LABELS } from "../utils/result-display";

export function ResultStatusBadge({ status }: { status: ResultStatus }) {
  return (
    <Badge
      variant="outline"
      className={status === "DRAFT"
        ? "rounded-none bg-bg-main text-text-body"
        : "rounded-none border-accent/30 bg-bg-active text-accent"}
    >
      {RESULT_STATUS_LABELS[status]}
    </Badge>
  );
}
