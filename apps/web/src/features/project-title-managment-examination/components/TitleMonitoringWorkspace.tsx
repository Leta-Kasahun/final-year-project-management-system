"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ErrorAlert,
  FilterMenu,
  SearchHighlight,
  TableSkeleton,
  TableToolbar,
} from "@/shared/components";
import { formatDisplayDate } from "@/shared/utils";
import { useTitleMonitoringController } from "../hooks";
import { TablePagination } from "./TablePagination";
import { TitleStatusBadge } from "./TitleStatusBadge";

const MONITORING_FILTER_OPTIONS = [
  { label: "All Statuses", value: "ALL" },
  { label: "Not Started", value: "NOT_STARTED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Under Review", value: "UNDER_REVIEW" },
  { label: "Title Approved", value: "APPROVED_TITLE_SELECTED" },
  { label: "All Rejected", value: "ALL_REJECTED" },
];

export function TitleMonitoringWorkspace() {
  const ctrl = useTitleMonitoringController();
  const rows = ctrl.monitoringQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="border border-[#E2E8F0] bg-white p-4">
        <h1 className="text-xl font-semibold text-[#0F172A]">
          Department Title Monitoring
        </h1>
        <p className="text-sm text-[#64748B]">
          Track project title submission rounds and approvals across all groups.
        </p>
      </div>

      <TableToolbar
        search={ctrl.search}
        onSearchChange={ctrl.setSearch}
        searchPlaceholder="Search groups or titles..."
        filters={
          <FilterMenu
            value={ctrl.statusFilter}
            onValueChange={ctrl.setStatusFilter}
            options={MONITORING_FILTER_OPTIONS}
            ariaLabel="Filter by title status"
          />
        }
      />

      {ctrl.monitoringQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : ctrl.monitoringQuery.error ? (
        <ErrorAlert
          error={ctrl.monitoringQuery.error}
          title="Unable to load title monitoring"
        />
      ) : (
        <div className="border border-[#E2E8F0] bg-white">
          <Table>
            <TableHeader>
              <TableRow className="border-[#E2E8F0] bg-[#EAF0F6] hover:bg-[#EAF0F6]">
                <TableHead className="font-semibold text-[#0F172A]">Group</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Leader</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Advisor</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Round</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Status</TableHead>
                <TableHead className="font-semibold text-[#0F172A]">
                  Approved Title
                </TableHead>
                <TableHead className="font-semibold text-[#0F172A]">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-[#64748B]"
                  >
                    No matching project groups found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.groupId}
                    className="border-[#E2E8F0] hover:bg-[#F0F9FF]"
                  >
                    <TableCell className="font-medium text-[#0F172A]">
                      <div>
                        <SearchHighlight
                          text={row.groupName}
                          query={ctrl.debouncedSearch}
                        />
                      </div>
                      <span className="text-xs text-[#64748B]">
                        {row.academicCycle.name} ({row.memberCount} members)
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-[#334155]">
                      {row.leaderName ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-[#334155]">
                      {row.advisorName ?? "Unassigned"}
                    </TableCell>
                    <TableCell className="text-sm text-[#334155]">
                      {row.latestRoundNumber > 0
                        ? `Round ${row.latestRoundNumber}`
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <TitleStatusBadge kind="round" status={row.latestStatus} />
                    </TableCell>
                    <TableCell className="max-w-xs text-sm text-[#0F172A]">
                      {row.approvedTitle ? (
                        <SearchHighlight
                          text={row.approvedTitle}
                          query={ctrl.debouncedSearch}
                        />
                      ) : (
                        <span className="text-[#64748B]">Pending</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-[#64748B]">
                      {formatDisplayDate(row.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <TablePagination
            pagination={ctrl.monitoringQuery.data?.pagination}
            onPageChange={ctrl.setPage}
          />
        </div>
      )}
    </div>
  );
}
