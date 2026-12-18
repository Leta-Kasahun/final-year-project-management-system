"use client";

import type { TitleRoundItem } from "../types";
import { TitlePdfActions } from "./TitlePdfActions";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface MemberTitleRoundViewProps {
  groupName: string;
  activeRound: TitleRoundItem | null;
  latestRejectedRound: TitleRoundItem | null;
  currentRoundNumber: number;
}

export function MemberTitleRoundView({
  groupName,
  activeRound,
  latestRejectedRound,
  currentRoundNumber,
}: MemberTitleRoundViewProps) {
  if (activeRound && activeRound.status !== "DRAFT") {
    return (
      <div className="border border-[#48B5E8] bg-[#EAF7FE] p-4 text-sm text-text-primary">
        <p className="font-semibold">
          Round {activeRound.roundNumber} is pending Examiner Committee review.
        </p>
        <p className="mt-1 text-text-body">
          You can inspect all submitted titles and attached concept papers in
          the history section below.
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="border border-border-default bg-bg-surface p-4 text-sm text-text-body">
        <p className="font-semibold text-text-primary">
          Group Member View ({groupName})
        </p>
        <p className="mt-1">
          Only your designated Group Leader can draft or submit project titles.
          You can review saved drafts, Examiner Committee feedback, and concept
          papers here.
        </p>
      </div>

      {latestRejectedRound ? (
        <div className="border border-[#DC2626]/40 bg-[#FEF2F2] p-4 text-sm text-text-primary">
          <p className="font-semibold text-[#DC2626]">
            Round {latestRejectedRound.roundNumber} was rejected — awaiting
            Group Leader resubmission for Round {currentRoundNumber}
          </p>
          {latestRejectedRound.decision?.feedback ? (
            <p className="mt-1 text-text-body">
              <span className="font-medium text-text-primary">
                Committee feedback:{" "}
              </span>
              {latestRejectedRound.decision.feedback}
            </p>
          ) : null}
        </div>
      ) : null}

      {activeRound && activeRound.titles.length > 0 ? (
        <div className="border border-border-default bg-bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-secondary px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Current Draft — Round {activeRound.roundNumber}
              </h2>
              <p className="text-xs text-text-secondary">
                Prepared by your Group Leader (not yet submitted)
              </p>
            </div>
            <TitleStatusBadge kind="round" status={activeRound.status} />
          </div>

          <div className="divide-y divide-border-default">
            {activeRound.titles.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start lg:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="text-xs font-semibold uppercase text-text-secondary">
                    Option {item.slotIndex}
                  </span>
                  <p className="text-sm font-semibold text-text-primary">
                    {item.title}
                  </p>
                  {item.description ? (
                    <p className="text-sm text-text-body">{item.description}</p>
                  ) : null}
                </div>

                <div className="shrink-0 lg:w-80">
                  <TitlePdfActions
                    titleId={item.id}
                    fileName={item.fileName}
                    hasFile={item.hasFile}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="border border-border-default bg-bg-surface p-6 text-sm text-text-secondary">
          No project title draft has been started for Round {currentRoundNumber}{" "}
          yet. Your Group Leader will prepare and submit the 3 title options.
        </div>
      )}
    </section>
  );
}
