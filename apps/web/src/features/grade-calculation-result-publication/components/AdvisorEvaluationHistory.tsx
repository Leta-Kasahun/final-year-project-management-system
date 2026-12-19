"use client";

import { ErrorAlert } from "@/shared/components";
import type { AdvisorEvaluationHistoryEntryDto } from "../types/advisor-evaluation.types";
import { formatResultTimestamp } from "../utils/result-display";

const HISTORY_ACTION_LABELS: Record<string, string> = {
  CREATED: "Evaluation created",
  DRAFT_UPDATED: "Draft saved",
  SUBMITTED: "Submitted for review",
  RETURNED: "Returned for correction",
  RESUBMITTED: "Resubmitted for review",
  APPROVED: "Approved by Department Head",
};

interface AdvisorEvaluationHistoryProps {
  items: AdvisorEvaluationHistoryEntryDto[];
  isLoading?: boolean;
  error?: unknown;
  variant?: "inline" | "card";
}

export function AdvisorEvaluationHistory({
  items,
  isLoading = false,
  error,
  variant = "inline",
}: AdvisorEvaluationHistoryProps) {
  if (!isLoading && !error && items.length === 0) return null;

  const wrapperClass =
    variant === "card"
      ? "border border-border-default bg-bg-surface p-6"
      : "border-t border-border-default pt-4";

  return (
    <section aria-label="Evaluation audit history" className={wrapperClass}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">
        Evaluation History
      </h3>
      {isLoading ? (
        <p className="text-xs text-text-secondary">Loading history…</p>
      ) : error ? (
        <ErrorAlert title="History unavailable" error={error} />
      ) : (
        <ul className="space-y-1.5 text-xs text-text-secondary">
          {items.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-1.5 last:border-b-0 last:pb-0"
            >
              <span>
                <strong className="text-text-primary">
                  {HISTORY_ACTION_LABELS[entry.action] ?? entry.action}
                </strong>{" "}
                (v{entry.version}) by {entry.actorName}
                {entry.reason ? ` — ${entry.reason}` : ""}
              </span>
              <time dateTime={entry.createdAt}>{formatResultTimestamp(entry.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
