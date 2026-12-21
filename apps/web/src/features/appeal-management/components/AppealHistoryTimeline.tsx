"use client";

import { formatDateTime } from "@/shared/utils/date.util";
import type { AppealHistoryDto } from "../types/appeal.types";

export function AppealHistoryTimeline({
  history,
}: {
  history: AppealHistoryDto[];
}) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-text-secondary">No workflow history recorded yet.</p>
    );
  }

  return (
    <ol className="space-y-3 border-l-2 border-border-default pl-4">
      {history.map((item) => (
        <li key={item.id} className="space-y-0.5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-text-primary">
              {item.action.replaceAll("_", " ")}
            </span>
            <span className="text-xs text-text-secondary">
              {item.actorName} ({item.actorRole.replaceAll("_", " ")})
            </span>
            <span className="text-xs text-text-secondary">
              &middot; {formatDateTime(item.createdAt)}
            </span>
            {item.isInternal && (
              <span className="border border-border-default bg-bg-main px-1.5 py-0.5 text-[11px] text-text-secondary">
                Internal
              </span>
            )}
          </div>
          {item.fromStatus && item.toStatus && item.fromStatus !== item.toStatus && (
            <p className="text-xs text-text-secondary">
              Status: {item.fromStatus.replaceAll("_", " ")} &rarr;{" "}
              {item.toStatus.replaceAll("_", " ")}
            </p>
          )}
          {item.reason && (
            <p className="text-sm text-text-body">{item.reason}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
