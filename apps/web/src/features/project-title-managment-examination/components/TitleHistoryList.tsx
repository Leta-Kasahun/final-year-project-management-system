"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDisplayDate } from "@/shared/utils";
import type { TitleRoundItem } from "../types";
import { TitlePdfActions } from "./TitlePdfActions";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface TitleHistoryListProps {
  rounds: readonly TitleRoundItem[];
  emptyMessage?: string;
}

export function TitleHistoryList({
  rounds,
  emptyMessage = "No title submission rounds recorded yet.",
}: TitleHistoryListProps) {
  if (rounds.length === 0) {
    return (
      <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {rounds.map((round) => (
        <Card key={round.id} className="rounded-none border-border-default bg-bg-surface shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-text-primary">
                Round {round.roundNumber}
              </CardTitle>
              <p className="text-xs text-text-secondary">
                {round.submittedAt
                  ? `Submitted ${formatDisplayDate(round.submittedAt)}`
                  : `Draft updated ${formatDisplayDate(round.updatedAt)}`}
              </p>
            </div>
            <TitleStatusBadge kind="round" status={round.status} />
          </CardHeader>

          <CardContent className="space-y-3 pt-4">
            {round.decision?.feedback ? (
              <div className="border border-border-default bg-bg-active px-3 py-2 text-sm text-text-primary">
                <span className="font-semibold">Committee Feedback: </span>
                {round.decision.feedback}
                <span className="block pt-1 text-xs text-text-secondary">
                  Reviewed by {round.decision.decidedBy.firstName}{" "}
                  {round.decision.decidedBy.lastName} on{" "}
                  {formatDisplayDate(round.decision.decidedAt)}
                </span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {round.titles.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 border border-border-default p-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase text-text-secondary">
                        Option {item.slotIndex}
                      </span>
                      <TitleStatusBadge kind="title" status={item.status} />
                    </div>
                    <p className="text-sm font-semibold text-text-primary">
                      {item.title}
                    </p>
                    <p className="text-xs text-text-body">{item.description}</p>
                    {item.reviewComment ? (
                      <p className="border-t border-border-default pt-1.5 text-xs text-text-error">
                        <span className="font-medium">Comment: </span>
                        {item.reviewComment}
                      </p>
                    ) : null}
                  </div>

                  <TitlePdfActions
                    titleId={item.id}
                    fileName={item.fileName}
                    fileSizeBytes={item.fileSizeBytes}
                    hasFile={item.hasFile}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
