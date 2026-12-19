"use client";

import type { DefenseDetailItem } from "../types";
import { formatDefenseDateTime, HISTORY_ACTION_LABELS } from "../utils";

export function DefenseHistoryList({
  history,
}: {
  history: DefenseDetailItem["history"];
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-text-primary">
        Defense &amp; Grading History
      </h3>
      {history.length === 0 ? (
        <p className="text-xs text-text-secondary">
          No history entries recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-border-default border border-border-default bg-bg-surface text-xs">
          {history.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5"
            >
              <div className="space-y-0.5">
                <div>
                  <span className="font-semibold text-text-primary">
                    {HISTORY_ACTION_LABELS[entry.action]}
                  </span>
                  <span className="ml-2 text-text-secondary">
                    by {entry.actor.firstName} {entry.actor.lastName}
                  </span>
                  {entry.newStatus ? (
                    <span className="ml-2 text-text-body">
                      ({entry.previousStatus ? `${entry.previousStatus} → ` : ""}
                      {entry.newStatus})
                    </span>
                  ) : null}
                </div>
                {entry.reason ? (
                  <p className="text-text-body">
                    <span className="font-medium text-text-secondary">
                      Reason:{" "}
                    </span>
                    {entry.reason}
                  </p>
                ) : null}
              </div>
              <span className="whitespace-nowrap tabular-nums text-text-secondary">
                {formatDefenseDateTime(entry.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
