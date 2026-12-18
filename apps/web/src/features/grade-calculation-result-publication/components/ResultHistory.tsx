"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorAlert, TableSkeleton } from "@/shared/components";
import { GRADING_LIMITS } from "../constants/grading.constants";
import { useResultHistory } from "../hooks/use-result-queries";
import type { ResultHistoryEntry } from "../types/result.types";
import {
  formatMark,
  formatResultTimestamp,
  RESULT_HISTORY_ACTION_LABELS,
  RESULT_STATUS_LABELS,
} from "../utils/result-display";
import { describeResultError } from "../utils/result-errors";
import { ResultPagination } from "./ResultPagination";
import type { ResultActorScope } from "../utils/result-permissions";

function HistoryEntry({ entry }: { entry: ResultHistoryEntry }) {
  const { previousState, newState } = entry;
  const previous = previousState ? `${RESULT_STATUS_LABELS[previousState.status]} → ` : "";
  return (
    <li className="space-y-1 border border-border-default bg-bg-surface p-3">
      <p className="font-semibold">{RESULT_HISTORY_ACTION_LABELS[entry.action]}</p>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-text-secondary">
        <time dateTime={entry.createdAt}>{formatResultTimestamp(entry.createdAt)}</time>
        <span className="text-sm wrap-anywhere">Actor {entry.actorId}</span>
      </div>
      <p className="text-sm">Status {previous}{RESULT_STATUS_LABELS[newState.status]} · Version {previousState ? `${previousState.version} → ` : ""}{newState.version}</p>
      {entry.action === "DRAFT_UPDATED" && (
        <p className="text-sm">
          Individual mark {formatMark(previousState?.individualMark ?? null, GRADING_LIMITS.INDIVIDUAL_MAX)}
          {" → "}{formatMark(newState.individualMark, GRADING_LIMITS.INDIVIDUAL_MAX)}
        </p>
      )}
      {newState.totalMark !== null && <p className="text-sm">Total {formatMark(newState.totalMark, GRADING_LIMITS.TOTAL_MAX)}</p>}
    </li>
  );
}

export function ResultHistory({ actor, resultId }: { actor: ResultActorScope; resultId: string }) {
  const [page, setPage] = useState(1);
  const query = useResultHistory(actor, resultId, { page, limit: 10 });

  if (query.isPending) return <TableSkeleton rows={2} />;
  if (query.isError) return (
    <div className="space-y-3">
      <ErrorAlert title="History unavailable" error={describeResultError(query.error, "Unable to retrieve grading history.")} />
      <Button variant="outline" onClick={() => void query.refetch()}>Retry history</Button>
    </div>
  );
  if (!query.data.total) return <p className="text-sm text-text-body">No grading history has been recorded.</p>;

  return (
    <section aria-label="Recorded grading events" className="space-y-3" aria-busy={query.isFetching}>
      <ol className="space-y-2">
        {query.data.items.map((entry) => <HistoryEntry key={entry.id} entry={entry} />)}
      </ol>
      {query.data.totalPages > 1 && (
        <ResultPagination pagination={query.data} label="events" onPageChange={setPage} />
      )}
    </section>
  );
}
