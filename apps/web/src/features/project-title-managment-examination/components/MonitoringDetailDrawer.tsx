"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorAlert, FormSkeleton, SideDrawer } from "@/shared/components";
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
    <SideDrawer
      open={Boolean(group)}
      onClose={onClose}
      size="lg"
      title={group?.groupName ?? "Group Title Details"}
      subtitle={
        group
          ? `${group.academicCycle.name} · Advisor: ${
              group.advisorName ?? "Unassigned"
            }`
          : "Team members, submitted titles, descriptions, and concept papers."
      }
      badge={
        group ? (
          <TitleStatusBadge kind="round" status={group.latestStatus} />
        ) : null
      }
      footer={
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-none border-[#E2E8F0] bg-white px-4 text-[#0F172A] hover:bg-[#F2F2F2]"
          >
            Close
          </Button>
        </div>
      }
    >
      {group ? (
        <div className="divide-y divide-[#E2E8F0]">
          <section className="pb-4">
            <button
              type="button"
              aria-expanded={teamOpen}
              onClick={() => setTeamOpen((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-left transition-colors hover:bg-[#F0F9FF]"
            >
              <div className="min-w-0">
                <span className="text-sm font-semibold text-[#0F172A]">
                  Team ({group.members.length} members)
                </span>
                <span className="ml-2 text-xs text-[#64748B]">
                  · Leader: {group.leaderName ?? "Not designated"}
                </span>
              </div>

              {teamOpen ? (
                <ChevronUp className="size-4 shrink-0 text-[#64748B]" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-[#64748B]" />
              )}
            </button>

            {teamOpen ? (
              group.members.length === 0 ? (
                <div className="border border-t-0 border-[#E2E8F0] p-4 text-xs text-[#64748B]">
                  No active team members listed.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] border border-t-0 border-[#E2E8F0]">
                  {group.members.map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-medium text-[#0F172A]">
                          {member.firstName} {member.lastName}
                        </span>
                        {member.studentId ? (
                          <span className="ml-2 text-xs text-[#64748B]">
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

          <section className="space-y-3 pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Submitted Titles, Descriptions &amp; PDFs
            </h2>

            {!group.latestSubmittedRoundId ? (
              <div className="border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#64748B]">
                {group.latestStatus === "DRAFT"
                  ? "This group has a saved draft only. Draft titles and PDFs remain private until submitted by the Group Leader."
                  : "This group has not submitted any project titles yet."}
              </div>
            ) : detailQuery.isLoading ? (
              <FormSkeleton fields={4} />
            ) : detailQuery.error ? (
              <ErrorAlert
                error={detailQuery.error}
                title="Unable to load submitted title details"
              />
            ) : detailQuery.data ? (
              <TitleHistoryList rounds={detailQuery.data.history} />
            ) : null}
          </section>
        </div>
      ) : null}
    </SideDrawer>
  );
}
