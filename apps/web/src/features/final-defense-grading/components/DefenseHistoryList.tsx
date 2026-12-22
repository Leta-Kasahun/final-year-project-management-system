"use client";

import { DrawerSection } from "@/shared/components";
import type { DefenseDetailItem } from "../types";
import { formatDefenseDateTime, HISTORY_ACTION_LABELS } from "../utils";

export function DefenseHistoryList({
  history,
}: {
  history: DefenseDetailItem["history"];
}) {
  return (
    <DrawerSection title="Defense & Grading History">
      {history.length === 0 ? (
        <p className="text-sm text-[#64748B]">
          No history entries recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-[#E2E8F0] text-xs">
          {history.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="space-y-0.5">
                <div>
                  <span className="font-semibold text-[#0F172A]">
                    {HISTORY_ACTION_LABELS[entry.action]}
                  </span>
                  <span className="ml-2 text-[#64748B]">
                    by {entry.actor.firstName} {entry.actor.lastName}
                  </span>
                  {entry.newStatus ? (
                    <span className="ml-2 text-[#334155]">
                      ({entry.previousStatus ? `${entry.previousStatus} → ` : ""}
                      {entry.newStatus})
                    </span>
                  ) : null}
                </div>
                {entry.reason ? (
                  <p className="text-[#334155]">
                    <span className="font-medium text-[#64748B]">
                      Reason:{" "}
                    </span>
                    {entry.reason}
                  </p>
                ) : null}
              </div>
              <span className="whitespace-nowrap tabular-nums text-[#64748B]">
                {formatDefenseDateTime(entry.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DrawerSection>
  );
}
