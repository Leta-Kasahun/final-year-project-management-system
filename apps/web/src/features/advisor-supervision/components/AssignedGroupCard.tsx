import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/shared/utils";
import type { AssignedGroupSummary } from "../types";
import {
  AttentionBadge,
  ProgressBadge,
  ReportStatusBadge,
  formatLabel,
} from "./SupervisionBadges";

interface AssignedGroupCardProps {
  group: AssignedGroupSummary;
  onView: () => void;
  onCreateReport: () => void;
}

export function AssignedGroupCard({
  group,
  onView,
  onCreateReport,
}: AssignedGroupCardProps) {
  return (
    <div className="flex flex-col border border-border-default bg-bg-surface">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-default p-4">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-text-primary">
            {group.name}
          </h3>
          <p className="mt-0.5 text-xs text-text-secondary">
            {group.academicCycle.name} · {group.members.length} students
            {group.isActive ? "" : " · Inactive"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {group.requiresAttention ? <AttentionBadge /> : null}
          {group.latestReport ? (
            <ReportStatusBadge status={group.latestReport.status} />
          ) : (
            <Badge
              variant="outline"
              className="rounded-none border-border-default bg-bg-main px-2 py-0.5 text-xs font-medium text-text-secondary"
            >
              No Report
            </Badge>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-3 p-4 text-sm">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
            Approved Title
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-text-primary">
            {group.approvedTitle?.title ?? "Not approved yet"}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="border border-border-default bg-bg-main/60 p-2.5">
            <p className="font-semibold uppercase tracking-wide text-text-secondary">
              Tasks
            </p>
            <p className="mt-1 font-medium text-text-primary">
              {group.taskProgress.completed}/{group.taskProgress.total} completed
            </p>
            <p
              className={
                group.taskProgress.overdue > 0
                  ? "text-danger"
                  : "text-text-secondary"
              }
            >
              {group.taskProgress.overdue} overdue
            </p>
          </div>
          <div className="border border-border-default bg-bg-main/60 p-2.5">
            <p className="font-semibold uppercase tracking-wide text-text-secondary">
              Proposal
            </p>
            <p className="mt-1 font-medium text-text-primary">
              {group.proposal
                ? formatLabel(group.proposal.status)
                : "Not submitted"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-2.5 text-xs">
          <span className="font-medium text-text-secondary">Latest report:</span>
          {group.latestReport ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-text-primary">
                Week {group.latestReport.reportingWeek}
              </span>
              <ProgressBadge progress={group.latestReport.overallProgress} />
              <span className="text-text-secondary">
                {formatDisplayDate(group.latestReport.updatedAt)}
              </span>
            </div>
          ) : (
            <span className="text-text-secondary">None created yet</span>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-t border-border-default bg-bg-main/40 p-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onView}
          className="h-9 flex-1 rounded-none border-border-default bg-bg-surface text-xs font-medium text-text-primary hover:bg-bg-hover"
        >
          Group Workspace
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onCreateReport}
          disabled={!group.isActive}
          className="h-9 flex-1 rounded-none bg-brand-primary text-xs font-medium text-white hover:bg-brand-hover"
        >
          New Weekly Report
        </Button>
      </div>
    </div>
  );
}
