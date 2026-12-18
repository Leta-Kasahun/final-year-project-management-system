"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatDisplayDate } from "@/shared/utils";
import type { TitleRoundItem } from "../types";
import { TitlePdfActions } from "./TitlePdfActions";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface TitleHistoryListProps {
  rounds: readonly TitleRoundItem[];
}

export function TitleHistoryList({ rounds }: TitleHistoryListProps) {
  const submittedRounds = rounds.filter((round) => round.status !== "DRAFT");
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});

  if (submittedRounds.length === 0) {
    return (
      <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
        No submitted title rounds recorded yet.
      </div>
    );
  }

  const toggleRound = (roundId: string, currentlyOpen: boolean) => {
    setOpenMap((prev) => ({ ...prev, [roundId]: !currentlyOpen }));
  };

  return (
    <div className="space-y-3">
      {submittedRounds.map((round, index) => {
        const isOpen = openMap[round.id] ?? index === 0;

        return (
          <section
            key={round.id}
            className="border border-border-default bg-bg-surface"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleRound(round.id, isOpen)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 bg-secondary px-4 py-3 text-left transition-colors hover:bg-bg-hover"
            >
              <div>
                <h3 className="text-sm font-semibold text-text-primary">
                  Round {round.roundNumber}
                </h3>
                <p className="text-xs text-text-secondary">
                  {round.submittedAt
                    ? `Submitted ${formatDisplayDate(round.submittedAt)}`
                    : `Updated ${formatDisplayDate(round.updatedAt)}`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <TitleStatusBadge kind="round" status={round.status} />
                {isOpen ? (
                  <ChevronUp className="size-4 text-text-secondary" />
                ) : (
                  <ChevronDown className="size-4 text-text-secondary" />
                )}
              </div>
            </button>

            {isOpen ? (
              <div className="space-y-3 border-t border-border-default p-4">
                {round.decision?.feedback ? (
                  <div className="border border-border-default bg-[#EAF7FE] px-3 py-2.5 text-sm text-text-primary">
                    <p>
                      <span className="font-semibold">Committee Feedback: </span>
                      {round.decision.feedback}
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      Reviewed by {round.decision.decidedBy.firstName}{" "}
                      {round.decision.decidedBy.lastName} on{" "}
                      {formatDisplayDate(round.decision.decidedAt)}
                    </p>
                  </div>
                ) : null}

                <div className="divide-y divide-border-default border border-border-default">
                  {round.titles.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 p-3.5 lg:flex-row lg:items-start lg:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold uppercase text-text-secondary">
                            Option {item.slotIndex}
                          </span>
                          <TitleStatusBadge kind="title" status={item.status} />
                        </div>
                        <p className="text-sm font-semibold text-text-primary">
                          {item.title}
                        </p>
                        <p className="text-sm text-text-body">
                          {item.description}
                        </p>
                        {item.reviewComment ? (
                          <p className="border-l-2 border-[#DC2626] pl-2.5 text-xs text-[#DC2626]">
                            <span className="font-semibold">
                              Examiner comment:{" "}
                            </span>
                            {item.reviewComment}
                          </p>
                        ) : null}
                      </div>

                      <div className="shrink-0 lg:w-80">
                        <TitlePdfActions
                          titleId={item.id}
                          fileName={item.fileName}
                          fileSizeBytes={item.fileSizeBytes}
                          hasFile={item.hasFile}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
