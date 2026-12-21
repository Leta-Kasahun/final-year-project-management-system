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
    <div className="flex flex-col border border-[#E2E8F0] bg-white">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E8F0] p-4">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A]">
            {group.name}
          </h3>
          <p className="text-xs text-[#64748B]">
            {group.academicCycle.name} • {group.members.length} students
            {group.isActive ? "" : " • Inactive"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {group.requiresAttention ? <AttentionBadge /> : null}
          {group.latestReport ? (
            <ReportStatusBadge status={group.latestReport.status} />
          ) : (
            <span className="border border-[#E2E8F0] bg-[#F1F5F9] px-2 py-0.5 text-xs text-[#64748B]">
              No Report
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-3 p-4 text-sm">
        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">
            Approved Title
          </p>
          <p className="mt-0.5 line-clamp-2 text-[#0F172A]">
            {group.approvedTitle?.title ?? "Not approved yet"}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="border border-[#E2E8F0] bg-[#F8FAFC] p-2">
            <p className="font-semibold uppercase text-[#64748B]">Tasks</p>
            <p className="mt-0.5 text-[#334155]">
              {group.taskProgress.completed}/{group.taskProgress.total}{" "}
              completed
            </p>
            <p className="text-[#DC2626]">
              {group.taskProgress.overdue} overdue
            </p>
          </div>
          <div className="border border-[#E2E8F0] bg-[#F8FAFC] p-2">
            <p className="font-semibold uppercase text-[#64748B]">Proposal</p>
            <p className="mt-0.5 text-[#334155]">
              {group.proposal
                ? formatLabel(group.proposal.status)
                : "Not submitted"}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">
            Latest Report
          </p>
          {group.latestReport ? (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#334155]">
                Week {group.latestReport.reportingWeek}
              </span>
              <ProgressBadge progress={group.latestReport.overallProgress} />
              <span className="text-xs text-[#64748B]">
                {formatDisplayDate(group.latestReport.updatedAt)}
              </span>
            </div>
          ) : (
            <p className="mt-0.5 text-xs text-[#64748B]">
              No weekly report submitted.
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-t border-[#E2E8F0] p-3">
        <button
          type="button"
          onClick={onView}
          className="h-8 flex-1 border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-[#3A5578] hover:bg-[#EAF0F6]"
        >
          View Group
        </button>
        <button
          type="button"
          onClick={onCreateReport}
          disabled={!group.isActive}
          className="h-8 flex-1 bg-[#48B5E8] px-3 text-xs font-medium text-white hover:bg-[#279FD8] disabled:cursor-not-allowed disabled:opacity-50"
        >
          New Report
        </button>
      </div>
    </div>
  );
}
