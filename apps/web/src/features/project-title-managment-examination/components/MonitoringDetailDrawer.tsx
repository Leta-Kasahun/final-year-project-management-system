"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { DashboardSkeleton, ErrorAlert } from "@/shared/components";
import { useTitleRoundDetail } from "../hooks";
import type { GroupTitleMonitoringItem } from "../types";
import { TitleHistoryList } from "./TitleHistoryList";
import { TitleStatusBadge } from "./TitleStatusBadge";

interface MonitoringDetailDrawerProps {
  group: GroupTitleMonitoringItem | null;
  onClose: () => void;
}

export function MonitoringDetailDrawer({
  group,
  onClose,
}: MonitoringDetailDrawerProps) {
  const [teamOpen, setTeamOpen] = useState(
    () => !group?.latestSubmittedRoundId,
  );
  const detailQuery = useTitleRoundDetail(group?.latestSubmittedRoundId ?? null);

  return (
    <Dialog open={Boolean(group)} onOpenChange={(next) => !next && onClose()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-3xl flex-col border-l border-border-default bg-bg-surface text-sm text-text-primary shadow-xl outline-none duration-150 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
        >
          <div className="shrink-0 border-b border-border-default bg-bg-surface px-6 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="text-lg font-semibold text-text-primary">
                  {group?.groupName ?? "Group Title Details"}
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-sm text-text-secondary">
                  {group
                    ? `${group.academicCycle.name} · Advisor: ${
                        group.advisorName ?? "Unassigned"
                      }`
                    : "Team members, submitted titles, descriptions, and concept papers."}
                </DialogDescription>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {group ? (
                  <TitleStatusBadge kind="round" status={group.latestStatus} />
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Close details"
                  className="cursor-pointer rounded-none text-text-secondary hover:text-text-primary"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {group ? (
              <>
                <section className="border border-border-default bg-bg-surface">
                  <button
                    type="button"
                    aria-expanded={teamOpen}
                    onClick={() => setTeamOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 bg-secondary px-4 py-3 text-left transition-colors hover:bg-bg-hover"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-text-primary">
                        Team ({group.members.length} members)
                      </span>
                      <span className="ml-2 text-xs text-text-secondary">
                        · Leader: {group.leaderName ?? "Not designated"}
                      </span>
                    </div>

                    {teamOpen ? (
                      <ChevronUp className="size-4 shrink-0 text-text-secondary" />
                    ) : (
                      <ChevronDown className="size-4 shrink-0 text-text-secondary" />
                    )}
                  </button>

                  {teamOpen ? (
                    group.members.length === 0 ? (
                      <div className="border-t border-border-default p-4 text-xs text-text-secondary">
                        No active team members listed.
                      </div>
                    ) : (
                      <div className="divide-y divide-border-default border-t border-border-default">
                        {group.members.map((member) => (
                          <div
                            key={member.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                          >
                            <div>
                              <span className="font-medium text-text-primary">
                                {member.firstName} {member.lastName}
                              </span>
                              {member.studentId ? (
                                <span className="ml-2 text-xs text-text-secondary">
                                  ({member.studentId})
                                </span>
                              ) : null}
                            </div>

                            {member.isLeader ? (
                              <Badge
                                variant="outline"
                                className="rounded-none border-[#48B5E8] bg-[#EAF7FE] font-medium text-[#279FD8]"
                              >
                                Leader
                              </Badge>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )
                  ) : null}
                </section>

                <section className="space-y-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Submitted Titles, Descriptions &amp; PDFs
                  </h2>

                  {!group.latestSubmittedRoundId ? (
                    <div className="border border-border-default bg-bg-main/40 p-4 text-sm text-text-secondary">
                      {group.latestStatus === "DRAFT"
                        ? "This group has a saved draft only. Draft titles and PDFs remain private until submitted by the Group Leader."
                        : "This group has not submitted any project titles yet."}
                    </div>
                  ) : detailQuery.isLoading ? (
                    <DashboardSkeleton />
                  ) : detailQuery.error ? (
                    <ErrorAlert
                      error={detailQuery.error}
                      title="Unable to load submitted title details"
                    />
                  ) : detailQuery.data ? (
                    <TitleHistoryList rounds={detailQuery.data.history} />
                  ) : null}
                </section>
              </>
            ) : null}
          </div>

          <div className="flex shrink-0 justify-end border-t border-border-default bg-bg-main/60 px-6 py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-none border-border-default bg-bg-surface px-4 text-text-primary"
            >
              Close
            </Button>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
